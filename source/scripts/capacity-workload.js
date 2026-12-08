// Bounded local-lab workload. Requires the demo author in realm-journalfit.json.
// Writes synthetic submissions, never credentials/tokens or manuscript text to evidence.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { createHash } from 'node:crypto';
import { buildDocx, compliantBody } from '../tests/fixtures/docx-builder.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2);
const directory = resolve(root, args[0] || 'evidence/capacity-finops/run-20261207-workload');
if (!existsSync(resolve(directory, '..')) || existsSync(directory)) {
    throw new Error('Choose a new output directory under an existing parent.');
}
const count = 30;
const spacingMs = 3000;
const condition = 'Bounded synthetic DOCX workload: 30 submissions, 3s spacing, mock scope; includes preflight and drain. Not a stress/peak test.';
const collector = spawn('python', ['automation/scripts/capture-capacity-finops.py', '--owner', 'RafaelKyKy',
    '--postgres-container', 'journalfit-postgres', '--samples', '5', '--interval', '20',
    '--condition', condition, '--output-dir', directory], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
let collectorLog = '';
collector.stdout.on('data', (data) => { collectorLog += data; process.stdout.write(data); });
collector.stderr.on('data', (data) => { collectorLog += data; process.stderr.write(data); });
const collectorDone = new Promise((resolveDone, reject) => {
    collector.on('error', reject);
    collector.on('close', resolveDone);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Node fetch may replace Host; Ingress routing requires the explicit vhost.
async function labFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    let body;
    if (options.body instanceof FormData) {
        const encoded = new Response(options.body);
        headers['Content-Type'] = encoded.headers.get('content-type');
        body = Buffer.from(await encoded.arrayBuffer());
    } else if (options.body) {
        body = Buffer.from(options.body.toString());
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
    if (body) headers['Content-Length'] = body.length;
    return new Promise((resolveResponse, reject) => {
        const req = request(url, { method: options.method || 'GET', headers }, (res) => {
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('error', reject);
            res.on('end', () => resolveResponse({ status: res.statusCode,
                ok: res.statusCode >= 200 && res.statusCode < 300,
                json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')) }));
        });
        req.setTimeout(15000, () => req.destroy(new Error('HTTP request timed out')));
        req.on('error', reject);
        req.end(body);
    });
}
const result = { started_at: new Date().toISOString(), condition, count, spacing_ms: spacingMs,
    endpoint: 'http://127.0.0.1:8088/api/manuscripts', dataset: 'synthetic OOXML fixture; 120-word abstract; no real manuscript',
    usage_classification: 'MOCK, not provider billing', submissions: [] };
const durations = [];
const tasks = [];
const active = new Set();
try {
    const realm = JSON.parse(readFileSync(resolve(root, 'deployment/keycloak/realm-journalfit.json')));
    const user = realm.users.find((u) => u.username === 'author.a');
    const password = user.credentials.find((c) => c.type === 'password').value;
    const authResponse = await labFetch('http://127.0.0.1:8088/realms/journalfit/protocol/openid-connect/token', {
        method: 'POST', headers: { Host: 'keycloak.localhost' },
        body: new URLSearchParams({ grant_type: 'password', client_id: 'journalfit-app', username: user.username, password }),
        signal: AbortSignal.timeout(15000),
    });
    if (!authResponse.ok) throw new Error(`Demo authentication HTTP ${authResponse.status}`);
    const token = (await authResponse.json()).access_token;
    const headers = { Host: 'journalfit.localhost', Authorization: `Bearer ${token}` };
    // Let collector inventory/preflight complete before starting submissions.
    await sleep(15000);
    const loadStart = performance.now();
    async function submit(index) {
        const row = { index, started_at: new Date().toISOString() };
        result.submissions.push(row);
        const started = performance.now();
        try {
            const body = compliantBody();
            body[0].text = `M08 synthetic capacity ${index}`;
            const file = await buildDocx({ body });
            row.bytes = file.length;
            row.sha256 = createHash('sha256').update(file).digest('hex');
            const form = new FormData();
            form.append('file', new Blob([file], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `m08-capacity-${index}.docx`);
            const response = await labFetch(result.endpoint, { method: 'POST', headers, body: form });
            row.upload_http = response.status;
            row.upload_ms = performance.now() - started;
            if (response.status !== 202) throw new Error(`Upload HTTP ${response.status}`);
            row.manuscript_id = (await response.json()).manuscript_id;
            const deadline = performance.now() + 90000;
            while (performance.now() < deadline) {
                const detailResponse = await labFetch(`${result.endpoint}/${row.manuscript_id}`, { headers });
                if (!detailResponse.ok) throw new Error(`Detail HTTP ${detailResponse.status}`);
                const detail = (await detailResponse.json()).data;
                row.format_status = detail.format.status;
                row.scope_status = detail.scope.status;
                if (['completed', 'failed'].includes(row.format_status)
                    && ['completed', 'skipped', 'delayed'].includes(row.scope_status)) break;
                await sleep(1000);
            }
            row.completed_both = row.format_status === 'completed' && row.scope_status === 'completed';
            row.elapsed_ms = performance.now() - started;
            durations.push(row.elapsed_ms);
            if (!row.completed_both) row.error = 'Both checks did not complete successfully within the polling window';
        } catch (err) {
            row.error = err.message;
        }
        row.finished_at = new Date().toISOString();
    }
    for (let index = 1; index <= count; index++) {
        // Bound concurrent upload+poll operations; failures remain in result.
        while (active.size >= 4) await Promise.race(active);
        const task = submit(index);
        active.add(task);
        task.finally(() => active.delete(task));
        tasks.push(task);
        if (index < count) await sleep(spacingMs);
    }
    await Promise.all(tasks);
    result.load_elapsed_seconds = (performance.now() - loadStart) / 1000;
    result.completed_both = result.submissions.filter((r) => r.completed_both).length;
    result.failed_or_incomplete = result.submissions.filter((r) => r.error).length;
    result.completed_per_second_observed = result.completed_both / result.load_elapsed_seconds;
    const sorted = durations.sort((a, b) => a - b);
    result.p95_end_to_end_ms = sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] || null;
    result.acceptance_target = 'All 30 uploads HTTP 202; format and mock scope completed; p95 <= 30000ms; zero failed/incomplete. Lab operational target, not production SLO.';
    result.acceptance_passed = result.completed_both === count && result.failed_or_incomplete === 0 && result.p95_end_to_end_ms <= 30000;
} catch (err) {
    result.error = err.message;
} finally {
    result.collector_exit_code = await collectorDone;
    result.finished_at = new Date().toISOString();
    if (existsSync(directory)) {
        writeFileSync(resolve(directory, 'workload.json'), JSON.stringify(result, null, 2) + '\n');
        writeFileSync(resolve(directory, 'workload-collector.txt'), collectorLog);
    }
    console.log(JSON.stringify({ completed: result.completed_both, failed: result.failed_or_incomplete,
        p95_ms: result.p95_end_to_end_ms, acceptance_passed: result.acceptance_passed, collector: result.collector_exit_code }));
    if (result.error || !result.acceptance_passed || result.collector_exit_code) process.exitCode = 1;
}
