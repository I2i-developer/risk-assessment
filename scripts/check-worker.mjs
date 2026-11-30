import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile('dist/server/index.js', 'utf8');
const worker = (await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)).default;
assert.equal(typeof worker.fetch, 'function');
const page = await worker.fetch(new Request('https://profiler.example/'), {});
assert.equal(page.status, 200);
const html = await page.text();
assert.match(html, /Plus\+Jakarta\+Sans/);
const asset = html.match(/src="(\/assets\/[^\"]+\.js)"/)[1];
assert.equal((await worker.fetch(new Request('https://profiler.example' + asset), {})).status, 200);
const logo = await worker.fetch(new Request('https://profiler.example/ideas2invest-logo.png'), {});
assert.deepEqual(Buffer.from(await logo.arrayBuffer()), await readFile('public/ideas2invest-logo.png'));
const status = await worker.fetch(new Request('https://profiler.example/api/google-sheets/status', { headers: { 'oai-authenticated-user-id': 'unit-test-user' } }), {});
assert.equal((await status.json()).status, 'not_configured');
assert.equal((await worker.fetch(new Request('https://profiler.example/api/google-sheets/status'), {})).status, 401);
const manifest = JSON.parse(await readFile('dist/.openai/hosting.json', 'utf8'));
assert.equal(manifest.static, undefined);
try {
  const local = await readFile('.local/google-sheets.env', 'utf8');
  const secret = local.trim().slice(local.indexOf('=') + 1);
  assert.ok(secret.length >= 32);
  assert.ok(!source.includes(secret), 'A connection secret must not appear in the Worker source.');
} catch (error) { if (error.code !== 'ENOENT') throw error; }
console.log('Worker assets, pending-connection state, authentication and secret exclusion checks passed.');
