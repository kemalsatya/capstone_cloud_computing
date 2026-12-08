#!/usr/bin/env python3
"""Capture reproducible source/SQL and portfolio checks; never deploys the source."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]


def now():
    return datetime.now(timezone.utc).isoformat()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir', type=Path, required=True)
    args = parser.parse_args()
    directory = args.output_dir.resolve()
    if not directory.parent.is_dir() or directory.exists():
        parser.error('Choose a new directory under an existing parent.')
    directory.mkdir()
    env = dict(os.environ, FINOPS_DB_TEST='1', PYTHONDONTWRITEBYTECODE='1')
    checks = [
        ('source-and-sql-tests', ['node', '--test'], ROOT / 'source'),
        ('capacity-regression', ['python', '-m', 'unittest', 'discover', '-s', 'automation/scripts/tests', '-p', 'test_capacity_finops.py'], ROOT),
        ('manifest-render', ['node', 'scripts/validate-m08-manifests.js'], ROOT / 'source'),
        ('shell-syntax', ['bash', '-n', 'automation/scripts/tests/test-milestone-09-capacity-finops.sh'], ROOT),
    ]
    for run in ('run-20261207-idle-v2', 'run-20261207-workload-v2'):
        checks.append((run + '-portfolio', ['python', 'automation/scripts/analyze-capacity-finops.py',
            '--directory', 'evidence/capacity-finops/' + run,
            '--assumptions', 'evidence/capacity-finops/finops-assumptions-20261207.json', '--check'], ROOT))
    checks.append(('diff-whitespace', ['git', 'diff', '--check'], ROOT))
    report = {'started_at': now(), 'classification': 'Source tests + disposable PostgreSQL SQL test + offline portfolio validation; not a live release',
              'checks': [], 'source_sha256': {}}
    for label, command, cwd in checks:
        result = subprocess.run(command, cwd=cwd, env=env, capture_output=True, text=True,
                                encoding='utf8', errors='replace', timeout=120)
        output = result.stdout + '\n[stderr]\n' + result.stderr
        (directory / (label + '.txt')).write_text(output, encoding='utf8')
        report['checks'].append({'label': label, 'command': command, 'cwd': str(cwd.relative_to(ROOT)),
                                  'exit_code': result.returncode, 'output_sha256': hashlib.sha256(output.encode()).hexdigest()})
        print(f'{label}: exit {result.returncode}')
    paths = [ROOT / 'source/FINOPS.md', ROOT / 'deployment/configmap.yaml']
    for location in ('source/src', 'source/tests', 'source/migrations', 'source/scripts', 'automation/scripts'):
        paths.extend(p for p in (ROOT / location).rglob('*') if p.suffix in ('.js', '.py', '.sql', '.sh', '.yaml'))
    for path in sorted(set(paths)):
        report['source_sha256'][path.relative_to(ROOT).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    report['finished_at'] = now()
    report['passed'] = all(check['exit_code'] == 0 for check in report['checks'])
    (directory / 'validation.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
    return 0 if report['passed'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
