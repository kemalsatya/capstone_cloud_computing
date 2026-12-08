"""Offline regression tests: current workload budgets and transparent unit cost."""
import copy
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location('capacity', ROOT / 'automation/scripts/analyze-capacity-finops.py')
capacity = importlib.util.module_from_spec(spec)
spec.loader.exec_module(capacity)


class CapacityTest(unittest.TestCase):
    def test_scope_and_garage_are_in_budget_without_double_counting_host(self):
        capture = json.loads((ROOT / 'evidence/capacity-finops/capture.json').read_text(encoding='utf8'))
        assumptions = json.loads((ROOT / 'evidence/capacity-finops/finops-assumptions.json').read_text(encoding='utf8'))
        capture['metadata']['file_sha256'] = {}  # Historical fixture, not a new runtime claim.
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            (directory / 'capture.json').write_text('{}')
            (directory / 'live-metrics.txt').write_text('fixture')
            before = capacity.derive(capture, assumptions, directory)
            base = copy.deepcopy(capture['inventory']['deployments'][1])
            def workload(name, cpu, ram, limit_cpu, limit_ram):
                result = copy.deepcopy(base)
                result.update(name=name, replicas=1, ready_replicas=1)
                result['containers'] = [{'resources': {'requests': {'cpu': cpu, 'memory': ram},
                    'limits': {'cpu': limit_cpu, 'memory': limit_ram}}}]
                return result
            capture['inventory']['deployments'].append(workload('journalfit-worker-scope', '50m', '128Mi', '200m', '256Mi'))
            capture['inventory']['statefulsets'] = [workload('garage', '100m', '128Mi', '500m', '512Mi')]
            after = capacity.derive(capture, assumptions, directory)
            for scenario in before['application_configured_scenarios']:
                old = before['application_configured_scenarios'][scenario]
                new = after['application_configured_scenarios'][scenario]
                self.assertEqual(new['requests']['cpu_m'] - old['requests']['cpu_m'], 150)
                self.assertEqual(new['requests']['ram_mib'] - old['requests']['ram_mib'], 256)
                self.assertEqual(new['limits']['ram_mib'] - old['limits']['ram_mib'], 768)
            self.assertEqual(before['vm'], after['vm'])
            self.assertEqual(after['finops']['infra_usd_month'], 141.8)
            self.assertAlmostEqual(after['finops']['abstract_llm_usd_per_call'], 0.000135)
            self.assertEqual(capacity.workload('default', 'journalfit-worker-scope-abc'), 'worker-scope')
            self.assertEqual(capacity.workload('default', 'garage-0'), 'garage')
            capture['inventory']['statefulsets'][0]['ready_replicas'] = 0
            with self.assertRaisesRegex(ValueError, 'garage'):
                capacity.derive(capture, assumptions, directory)


if __name__ == '__main__':
    unittest.main()
