# M08 Capacity & FinOps Implementation Plan

> **For agentic workers:** Execute inline, task-by-task using executing-plans, with verification checkpoints. The user approved implementation in this session.

**Goal:** Refresh M8 evidence for the current JournalFit stack and make AI unit-cost traceable without claiming simulated tokens are provider billing.

**Architecture:** Keep the existing Express/pg-boss architecture. Add an append-only-per-attempt AI ledger with price snapshots and preserve usage before output validation; derive capacity scenarios from live Deployments and StatefulSets. Preserve the November portfolio as historical evidence and capture December runs in new directories.

**Tech Stack:** Node.js ESM, PostgreSQL, pg-boss, Python standard library/Pillow, Kubernetes/k3d, Groq-compatible HTTP API.

**Spec:** User-approved audit in this conversation; lecturer guideline §7, §9, §10 M8, §14 (5%), §15.1 chapters 10–12.

## Global Constraints

- Initial implementation did not authorize commit/push. Follow-up approval explicitly permits commit/push to `feat/m08-capacity-finops-refresh` and switching the lab Argo Application to that branch; no merge to main. Preserve user changes when preparing the release.
- Keep min 2 API replicas, probes, JWT, non-root and existing security controls.
- No fabricated outputs. Separate CONFIGURED, MEASURED, MOCK and ASSUMED.
- No unsolicited paid API calls: live environment currently uses mock; quote historical prices with their actual retrieval date.
- A token threshold is a soft quota, not a guaranteed monetary spending cap; unknown usage after network timeout remains explicitly unknown.
- Record source/runtime mismatch; do not redeploy an unreviewed image merely to make evidence appear consistent.

### Task 1: Durable AI attempt accounting

Files: `source/migrations/004_ai_usage_attempts.sql`, `source/scripts/run-migrations.js`, `source/src/modules/ai/usage.repository.js`, `source/src/modules/ai/{index,groq,mock}.js`, `source/src/modules/workers/scope.worker.js`, `source/src/config/env.js`, `source/tests/{ai,scope-worker}.test.js`.

Interfaces: worker creates one ledger attempt before a provider call; `checkScope(input, onUsage)` awaits `onUsage({ai_provider, ai_model, tokens_in, tokens_out, usage_known})` before validating output. Ledger records model, price snapshot, synthetic/provider classification, timestamps, outcome/error, and known or unknown usage.

- [x] Add SQL with UUID primary key, tenant/manuscript references, nonnegative token/price checks, precision NUMERIC(20,12), and monthly tenant index. Migration remains repeatable.
- [x] Add `start`, `recordUsage`, `finish` repository methods. Monthly tenant totals use ledger attempts plus legacy check results only where no attempt exists, avoiding double counting.
- [x] Require explicit nonnegative prices for Groq and set max completion tokens (default 512). Keep mock prices zero.
- [x] Add tests that simulate invalid provider JSON with known usage, missing provider usage, callback failure, and pricing validation. Update worker tests with ledger doubles; verify failed validation does not erase usage.
- [x] Run `node --test tests/ai.test.js tests/scope-worker.test.js tests/tenant-admin.test.js`, then `npm.cmd test`.

### Task 2: Current-stack capacity and cost tooling

Files: `automation/scripts/{capture,analyze,render}-capacity-finops.py`, `automation/scripts/tests/test_capacity_finops.py`.

Interfaces: collector inventory adds StatefulSets and whitelisted AI configuration, plus condition labels; analyzer includes both workers and Garage in baseline/HPA/surge, explicitly lists workload budgets and rollout assumptions. Price input remains the existing JSON schema.

- [x] Capture worker-scope/Garage/config file hashes, StatefulSet resources/readiness, known AI/storage config, and aggregate read-only AI usage (no manuscript text or secrets).
- [x] Include worker-scope/Garage as named measured groups and configured fixed workloads; ensure legacy captures still parse.
- [x] Render conclusions from current capture rather than fixed claims about absent AI/S3 or under-reserved Keycloak.
- [x] Run meaningful offline tests for newly included resources, shared-host non-double-counting and unit-cost arithmetic.

### Task 3: Measured evidence and acceptance

Files: `evidence/capacity-finops/run-20261207-*/`, `source/scripts/capacity-workload.js`, `automation/scripts/{summarize,verify}-m08.py`, `evidence/capacity-finops/README.md`, `evidence/capacity-finops/report-chapters-10-12.md`, `source/FINOPS.md`. Node workload reuses the existing DOCX fixture builder; no new ZIP dependency is needed.

- [x] Capture fresh five-sample idle baseline without overwriting November artifacts; identify runtime image and local working-tree hashes.
- [x] Run a bounded synthetic DOCX workload through authorized API upload and poll format/scope completion; record rate, durations, failure count and dataset limits, with concurrent capacity sampling.
- [x] Use a test-only tenant/data label; do not log JWT, credentials or abstract text. Report mock usage as synthetic.
- [x] Calculate infra/check and projected provider cost from transparent volume/pricing assumptions; do not treat workload capacity as monthly throughput proof.
- [x] Write all nine evidence fields, headroom interpretation, limitations and prioritized roadmap; map each lecturer requirement to an artifact.
- [x] Render new evidence image and run analyzer `--check` on the new directory, full source tests, Python tests and `git diff --check`.

## Self-review

Coverage: Task 2+3 resources/headroom; Task 1+3 cost/unit-cost; Task 3 optimization, roadmap and nine-field evidence. No billed-provider evidence is claimed for mock execution. Source implementation and deployed image remain separately identified until a later release.

## Execution outcome

- Final verification: `evidence/capacity-finops/verification-20261207-v3/validation.json`: all seven checks exit 0, 120 source/SQL tests pass, 1 optional skip; manifest render (17 resources), shell syntax, capacity regression, both run portfolios and whitespace diff. Prior v2 passed five checks; final verification includes the normalized shell file and new manifest validator.
- Workload: 30/30 completed both checks, zero terminal failures, p95 10.352s; DB shows 19 additional format retries, zero scope retries. Queue consumer/peak backlog isolation is a documented follow-up, not an established capacity bound.
- Official pricing rechecked 2026-12-07: Groq gpt-oss-20b 0.17/0.36 USD per million; new assumptions preserve November's historical values separately.
- Release follow-up: live desired tag 9717c05 is unavailable, Ready pods are ceaab85, Argo OutOfSync/Degraded. Migration/image release and provider billing/quality evidence remain explicit P1/P2 roadmap work. No commit/push or change to Argo controls was performed.

## Approved runtime completion (follow-up)

- [ ] Back up the current DB and capture pre-release counts, queue status and Argo failure details without secrets.
- [ ] Fix immutable Job updates using Sync hook wave 1, BeforeHookCreation/HookSucceeded; run only migration 004 and verify schema. API and both workers use wave 2. Initial databases still require schema and migrations 001–003 before this release hook.
- [ ] Commit source/tooling + release ordering, build/push immutable source-SHA image, then commit desired image reference. Push only the approved branch and switch Argo lab to it.
- [ ] Stop only duplicate Compose format/scope consumers (keep containers/data) during verification so jobs execute on the released Kubernetes workers.
- [ ] Verify rollout, migration, upload→scope→ledger→tenant totals and counter persistence across worker replacement; no paid Groq call is needed for M08 baseline.
- [ ] Capture capacity and GitOps evidence at the released revision, including resource budget, unit cost, exact source/image/manifest identities; publish evidence and verify Synced/Healthy at the final evidence revision.
