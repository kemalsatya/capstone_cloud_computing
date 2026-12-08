import { spawnSync } from 'node:child_process';
import YAML from 'yaml';

const deployment = new URL('../../deployment/', import.meta.url);
const { fileURLToPath } = await import('node:url');
const rendered = spawnSync('kubectl', ['kustomize', fileURLToPath(deployment)], { encoding: 'utf8' });
if (rendered.status !== 0) throw new Error(rendered.stderr);
const resources = YAML.parseAllDocuments(rendered.stdout);
for (const doc of resources) {
    if (doc.errors.length) throw new Error(doc.errors.map((err) => err.message).join('\n'));
}
const scope = resources.map((doc) => doc.toJSON()).find((r) => r.metadata.name === 'journalfit-worker-scope');
if (scope.spec.template.spec.containers[0].resources.requests.cpu !== '50m') {
    throw new Error('Unexpected scope-worker resource request');
}
console.log(`PASS: rendered ${resources.length} Kubernetes resources; scope worker resource budget present`);
