# M08 — run-20261207-idle-v2

## Evidence standard (§9)

| Field | Evidence |
|---|---|
| **Scope** | Backend, format/scope workers, Keycloak, Garage, all-namespace pod/node and shared Docker-host demand; resource worksheet and projected unit cost. |
| **Owner** | RafaelKyKy / Team 7; AI-assisted collection/analysis, for owner review. |
| **Source / Version** | Git ceaab8567bfcedc7793ac603c20e61191930bb9f, branch feat/m08-capacity-finops-refresh; working-tree hashes in capture. Ready API/worker pods run ceaab85; Deployment desired tag 9717c05 is stalled. New ledger source is separately tested, not deployed. |
| **Timestamp** | 2026-12-07T15:05:51+00:00 to 2026-12-07T15:07:52+00:00 UTC. |
| **Method** | 5 sequential samples, 20.0s pause; kubectl top, pod/controller inventory, docker stats, /proc; API JWT probes. Idle; probes, polling and monitoring; no load generator. |
| **Observation** | Idle/probes only; no submissions in this run. RAM host headroom 42.51–44.90%. Worker scope and Garage measured. Argo OutOfSync/Degraded and three ImagePullBackOff pods remain visible in inventory. |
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
python automation/scripts/analyze-capacity-finops.py --directory evidence/capacity-finops/run-20261207-idle-v2 --assumptions evidence/capacity-finops/finops-assumptions-20261207.json --check
```
