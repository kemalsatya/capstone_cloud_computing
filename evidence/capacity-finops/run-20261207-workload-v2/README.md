# M08 — run-20261207-workload-v2

## Evidence standard (§9)

| Field | Evidence |
|---|---|
| **Scope** | Backend, format/scope workers, Keycloak, Garage, all-namespace pod/node and shared Docker-host demand; resource worksheet and projected unit cost. |
| **Owner** | RafaelKyKy / Team 7; AI-assisted collection/analysis, for owner review. |
| **Source / Version** | Git ceaab8567bfcedc7793ac603c20e61191930bb9f, branch feat/m08-capacity-finops-refresh; working-tree hashes in capture. Ready API/worker pods run ceaab85; Deployment desired tag 9717c05 is stalled. New ledger source is separately tested, not deployed. |
| **Timestamp** | 2026-12-07T15:12:40+00:00 to 2026-12-07T15:14:28+00:00 UTC. |
| **Method** | 5 sequential samples, 20.0s pause; kubectl top, pod/controller inventory, docker stats, /proc; API JWT probes. Bounded synthetic DOCX workload: 30 submissions, 3s spacing, mock scope; includes preflight and drain. Not a stress/peak test. |
| **Observation** | 30/30 completed both checks; p95 10.352s; acceptance_passed=True. RAM host headroom 42.06–44.57%. Worker scope and Garage measured. Argo OutOfSync/Degraded and three ImagePullBackOff pods remain visible in inventory. |
| **Interpretation** | Serving pods sustain the bounded synthetic workflow; headroom is baseline evidence, not maximum capacity. Configured steady-state budgets include both workers and Garage; reservations also include stalled surge pods. |
| **Limitation** | Mock AI only, small synthetic files, five short samples; no production throughput/provider bill or node HA proof. Docker app/worker/Garage/Keycloak copies also run outside K8s and are included in host demand. Stalled rollout prevents a healthy-release claim. Unknown provider usage cannot be inferred as zero. |
| **Decision Supported** | Retain minimum 2 APIs and current security/probes; repair immutable-artifact GitOps handoff before rightsizing; validate Keycloak memory and representative file loads; release ledger with migration before measuring real provider spending. |

## Artefacts

- [Raw capture](capture.json) and [command log](live-metrics.txt)
- [Calculated worksheet](calculation-tables.md) and [analysis](analysis.json)
- [Evidence image](09_evidence.jpg)
- [Assumptions](../finops-assumptions-20261207.json) and [M08 interpretation/roadmap](../M08-refresh-20261207.md)

## Reproduce offline

```powershell
python automation/scripts/analyze-capacity-finops.py --directory evidence/capacity-finops/run-20261207-workload-v2 --assumptions evidence/capacity-finops/finops-assumptions-20261207.json --check
```

## Bounded workload acceptance

30/30 completed both checks; p95 10.352s; acceptance_passed=True.

- [Upload/poll timings and IDs](workload.json)
- [Post-run DB aggregate](workload-usage.json)

Synthetic records remain labeled `m08-capacity-N.docx` under demo tenant-a; no user documents were changed or removed.
The 30s p95 acceptance target is a lab target for this dataset. Polling at 1s adds measurement granularity; results include queue waits.
