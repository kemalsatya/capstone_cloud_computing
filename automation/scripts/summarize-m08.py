#!/usr/bin/env python3
"""Build M08 run notes and aggregate only the synthetic workload's DB rows."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--directory', type=Path, required=True)
    args = parser.parse_args()
    directory = args.directory.resolve()
    capture = json.loads((directory / 'capture.json').read_text(encoding='utf8'))
    analysis = json.loads((directory / 'analysis.json').read_text(encoding='utf8'))
    workload_path = directory / 'workload.json'
    workload = json.loads(workload_path.read_text()) if workload_path.exists() else None
    usage = None
    if workload and workload.get('completed_both'):
        ids = [r['manuscript_id'] for r in workload['submissions']]
        if not all(re.fullmatch(r'ms-[a-f0-9-]+', key) for key in ids):
            raise ValueError('Unexpected manuscript ID')
        quoted = ','.join("'" + key + "'" for key in ids)
        sql = f"""SELECT json_build_object('checks', (SELECT json_agg(t) FROM
            (SELECT check_type, status, COALESCE(ai_provider,'none') AS provider,
                COALESCE(ai_model,'none') AS model, COUNT(*) AS checks,
                SUM(tokens_in) AS tokens_in, SUM(tokens_out) AS tokens_out,
                SUM(est_cost_usd) AS estimated_usd, SUM(attempt_count) AS attempts
             FROM check_results WHERE manuscript_id IN ({quoted})
             GROUP BY check_type,status,ai_provider,ai_model ORDER BY check_type) t),
             'jobs', (SELECT json_agg(j) FROM
               (SELECT name,state,COUNT(*) AS jobs,SUM(retry_count) AS retries
                FROM pgboss.job WHERE data->>'manuscriptId' IN ({quoted})
                GROUP BY name,state ORDER BY name,state) j),
             'ledger_present', to_regclass('public.ai_usage_attempts') IS NOT NULL);"""
        command = ['docker', 'exec', '-i', 'journalfit-postgres', 'psql', '-U', 'capstone',
                   '-d', 'journalfit', '-v', 'ON_ERROR_STOP=1', '-At']
        result = subprocess.run(command, input=sql, capture_output=True, text=True, check=True)
        usage = {'captured_at': datetime.now(timezone.utc).isoformat(), 'method': ' '.join(command),
                 'query': sql, 'exit_code': result.returncode, 'observation': json.loads(result.stdout),
                 'classification': 'MOCK tokens from check_results for these 30 synthetic submissions only; not provider usage'}
        (directory / 'workload-usage.json').write_text(json.dumps(usage, indent=2) + '\n', encoding='utf8')
    metadata = capture['metadata']
    workload_note = (f"{workload.get('completed_both', 0)}/30 completed both checks; "
                     f"p95 {workload.get('p95_end_to_end_ms', 0)/1000:.3f}s; "
                     f"acceptance_passed={workload.get('acceptance_passed', False)}.") if workload else 'Idle/probes only; no submissions in this run.'
    lines = ['# M08 — ' + directory.name, '', '## Evidence standard (§9)', '', '| Field | Evidence |', '|---|---|',
        '| **Scope** | Backend, format/scope workers, Keycloak, Garage, all-namespace pod/node and shared Docker-host demand; resource worksheet and projected unit cost. |',
        f"| **Owner** | {metadata['owner']} / Team 7; AI-assisted collection/analysis, for owner review. |",
        f"| **Source / Version** | Git {analysis['source']['commit']}, branch {analysis['source']['branch']}; working-tree hashes in capture. Ready API/worker pods run ceaab85; Deployment desired tag 9717c05 is stalled. New ledger source is separately tested, not deployed. |",
        f"| **Timestamp** | {metadata['started_at']} to {metadata['finished_at']} UTC. |",
        f"| **Method** | {metadata['sample_count']} sequential samples, {metadata['pause_between_samples_seconds']}s pause; kubectl top, pod/controller inventory, docker stats, /proc; API JWT probes. {metadata['load_condition']} |",
        f"| **Observation** | {workload_note} RAM host headroom {analysis['vm']['ram_headroom_percent']['min']:.2f}–{analysis['vm']['ram_headroom_percent']['max']:.2f}%. Worker scope and Garage measured. Argo OutOfSync/Degraded and three ImagePullBackOff pods remain visible in inventory. |",
        '| **Interpretation** | Serving pods sustain the bounded synthetic workflow; headroom is baseline evidence, not maximum capacity. Configured steady-state budgets include both workers and Garage; reservations also include stalled surge pods. |',
        '| **Limitation** | Mock AI only, small synthetic files, five short samples; no production throughput/provider bill or node HA proof. Docker app/worker/Garage/Keycloak copies also run outside K8s and are included in host demand. Stalled rollout prevents a healthy-release claim. Unknown provider usage cannot be inferred as zero. |',
        '| **Decision Supported** | Retain minimum 2 APIs and current security/probes; repair immutable-artifact GitOps handoff before rightsizing; validate Keycloak memory and representative file loads; release ledger with migration before measuring real provider spending. |', '',
        '## Artefacts', '',
        '- [Raw capture](capture.json) and [command log](live-metrics.txt)',
        '- [Calculated worksheet](calculation-tables.md) and [analysis](analysis.json)',
        '- [Evidence image](09_evidence.jpg)',
        '- [Assumptions](../finops-assumptions-20261207.json) and [M08 interpretation/roadmap](../M08-refresh-20261207.md)', '',
        '## Reproduce offline', '', '```powershell',
        f'python automation/scripts/analyze-capacity-finops.py --directory evidence/capacity-finops/{directory.name} --assumptions evidence/capacity-finops/finops-assumptions-20261207.json --check', '```', '']
    if workload:
        lines.extend(['## Bounded workload acceptance', '', workload_note, '',
            '- [Upload/poll timings and IDs](workload.json)',
            '- [Post-run DB aggregate](workload-usage.json)', '',
            'Synthetic records remain labeled `m08-capacity-N.docx` under demo tenant-a; no user documents were changed or removed.',
            'The 30s p95 acceptance target is a lab target for this dataset. Polling at 1s adds measurement granularity; results include queue waits.', ''])
    (directory / 'README.md').write_text('\n'.join(lines), encoding='utf8')
    print(f'Wrote notes/usage: {directory}')


if __name__ == '__main__':
    main()
