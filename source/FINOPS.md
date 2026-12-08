# AI cost metering — M08

## What is counted

`ai_usage_attempts` stores one attempt before invoking mock/Groq. Known response usage is saved before parsing or validating model output. Invalid JSON/schema and failed downstream persistence can therefore retain cost. A timeout, missing usage or failed usage write remains unknown; no invoice or exactly-once inference guarantee is made.

Each attempt records tenant/manuscript, provider/model, `usage_kind`, price snapshot, pricing URL/date, max output budget, status, timestamps and error code. No prompt/abstract/API key is logged. Prices and USD estimates use PostgreSQL NUMERIC(20,12). Existing `check_results.est_cost_usd` is widened to the same precision.

Monthly totals read `ai_usage_accounting`: all attempts plus legacy final results only where no ledger attempt exists. This prevents counting a successful attempt again as a final result. Failed known usage is included; `unknown_usage_attempts` reports exposure outside the known-cost sum. Legacy amounts retain historical rounding and cannot reconstruct old retries.

Mock token estimates remain synthetic. Mock provider cost is always zero, regardless of configured real-provider prices. `mock_tokens` separates those estimates in the API; `total_tokens` still includes them for demo quota compatibility.

## Release sequence

1. Review/test source and SQL; back up the existing database using the recovery runbook.
2. Apply `004_ai_usage_attempts.sql` before deploying code that queries the new view. The existing migration runner includes 004; use the controlled db-setup/release path.
3. Publish a versioned image and update the reviewed GitOps source; verify digest and Healthy/Synced rollout. Current M08 capture had stalled tag `9717c05` while Ready pods were `ceaab85`.
4. In mock, submit one synthetic DOCX, verify attempt row, price zero, API `mock_tokens` and known totals. Restart worker and verify DB totals persist; Prometheus counters alone reset.
5. For real Groq, set Secret `GROQ_API_KEY`, mode/model, verified explicit prices, URL/date and max completion tokens. Re-test usage/error paths and quality before using observed averages in FinOps.

Example reference configuration (published rates retrieved **2026-12-07**, recheck before use):

```dotenv
AI_MODE=groq
GROQ_MODEL=openai/gpt-oss-20b
AI_PRICE_IN_PER_1M=0.17
AI_PRICE_OUT_PER_1M=0.36
AI_PRICING_SOURCE=https://console.groq.com/docs/models
AI_PRICING_RETRIEVED_ON=2026-12-07
AI_MAX_OUTPUT_TOKENS=512
AI_TIMEOUT_MS=30000
```

Zero prices are accepted only when explicitly set, with provenance; absent/invalid prices fail worker startup in Groq mode. Max completion tokens includes reasoning; it is a cap, not expected usage. Input length also affects cost. The date and pricing source are operator assertions, not automatic pricing verification.

## Quota and accounting limitations

`ai_monthly_token_quota` is a **soft token threshold**: the worker skips when known monthly usage has already reached it. No token reservation or monetary hard cap exists. One call, concurrent workers, retry and unknown usage may exceed the remaining allowance. A value 0 means no threshold. Configure provider-side spend/rate limits for an external ceiling.

An attempt with unknown usage is not free. After connection loss, the provider may have processed it. Reconcile with provider billing/export; do not invent tokens. Failed writes can leave a `started` row; operator reconciliation should review aged rows. Completed checks are idempotently skipped, but a crash after provider response and before successful completion may cause another billable attempt.

Ledger records survive manuscript deletion through nullable FK but restrict tenant deletion to preserve accounting. Export/archive and explicitly manage tenant lifecycle before deletion. Rollback requires rolling code back first, exporting ledger data, then dropping view/table if appropriate; the precision widening may safely remain.

## Verification

```powershell
# Unit/application tests; skips opt-in external checks when not enabled.
npm.cmd test

# From source/: creates and drops ONLY its own disposable database in the lab container.
$env:FINOPS_DB_TEST='1'
node --test tests/finops-ledger.integration.test.js
```

Integration verifies repeatable SQL, failed/unknown usage, sub-micro-dollar precision, tenant separation and no legacy double count. Groq HTTP tests use stubbed responses without network billing. Live M08 workloads use the previously deployed mock image, not this new ledger source.
