#!/usr/bin/env python3
"""Capture release commands and DB safety evidence without environment/Secret values.

Use `record --label LABEL -- COMMAND ...` for non-secret operational commands.
Database backups are excluded from Git and never copied into public evidence.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'evidence/capacity-finops/release-20261207'


def now():
    return datetime.now(timezone.utc).isoformat()


def record(label, command, timeout=300, input=None):
    path = OUT / (label + '.json')
    if path.exists():
        raise ValueError('Evidence label already exists: ' + label)
    started = now()
    result = subprocess.run(command, cwd=ROOT, capture_output=True, input=input, timeout=timeout)
    data = {'started_at': started, 'finished_at': now(), 'command': command,
            'exit_code': result.returncode, 'stdout': result.stdout.decode('utf8', errors='replace'),
            'stderr': result.stderr.decode('utf8', errors='replace')}
    path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf8')
    print(label + ': exit ' + str(result.returncode))
    if result.returncode:
        print(data['stderr'])
        raise SystemExit(result.returncode)
    return data


def backup():
    directory = ROOT / 'evidence/reliability-recovery/backup_m08_20261207'
    if not directory.parent.is_dir() or directory.exists():
        raise ValueError('Choose a fresh backup directory')
    directory.mkdir()
    path = directory / 'journalfit.dump'
    started = now()
    with path.open('xb') as output:
        result = subprocess.run(['docker', 'exec', 'journalfit-postgres', 'pg_dump', '-U', 'capstone',
                                 '-d', 'journalfit', '-Fc'], stdout=output, stderr=subprocess.PIPE, timeout=90)
    if result.returncode:
        raise RuntimeError(result.stderr.decode())
    with path.open('rb') as source:
        listed = subprocess.run(['docker', 'exec', '-i', 'journalfit-postgres', 'pg_restore', '--list'],
                                stdin=source, capture_output=True, timeout=30)
    if listed.returncode:
        raise RuntimeError(listed.stderr.decode())
    # Store only metadata in the public portfolio, not SQL contents or TOC names.
    (OUT / 'database-backup.json').write_text(json.dumps({
        'started_at': started, 'finished_at': now(), 'database': 'journalfit',
        'method': 'pg_dump -Fc; pg_restore --list validates archive readability',
        'path_local_gitignored': path.relative_to(ROOT).as_posix(), 'bytes': path.stat().st_size,
        'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'archive_list_exit_code': listed.returncode,
        'limitation': 'Safety backup before additive migration; archive listing is not restore verification.'
    }, indent=2) + '\n', encoding='utf8')
    print('Backup captured and archive readable; data excluded from Git.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action', required=True)
    sub.add_parser('backup')
    rec = sub.add_parser('record')
    rec.add_argument('--label', required=True)
    rec.add_argument('command', nargs=argparse.REMAINDER)
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    if args.action == 'backup':
        backup()
    else:
        command = args.command[1:] if args.command[:1] == ['--'] else args.command
        if not command:
            parser.error('A command is required')
        record(args.label, command, timeout=600)


if __name__ == '__main__':
    main()
