import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createLocalSheetsMiddleware } from '../server/local-sheets.js';
import { DESTINATION, handleSheetsApi } from '../server/sheets-api.js';
import { VERSION } from '../src/model.js';

test('local preview serves JSON status and passes acknowledged saves to the signed server handler', async t => {
  let appends = 0;
  const env = { SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/testDeployment/exec', SHEETS_SIGNING_SECRET: 'test-only-local-secret-at-least-thirty-two-characters' };
  const middleware = createLocalSheetsMiddleware(env, (request, settings) => handleSheetsApi(request, settings, async (_url, options) => {
    const payload = JSON.parse(JSON.parse(options.body).payload);
    assert.deepEqual(payload.destination, DESTINATION);
    if (payload.action === 'append') appends++;
    return Response.json({ status: 'success', ...DESTINATION, ...(payload.action === 'append' ? { assessmentId: payload.record.id, row: 8 } : {}) });
  }));
  const server = createServer((req, res) => middleware(req, res, () => { res.writeHead(404); res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const status = await fetch(`${origin}/api/google-sheets/status`);
  assert.equal(status.headers.get('content-type'), 'application/json');
  assert.equal((await status.json()).status, 'ready');
  assert.equal(appends, 0);
  const now = new Date().toISOString();
  const record = { id: 'd575cf86-81c1-4365-8300-7efb2f36ae51', client: { name: 'Test Investor', email: 'test@example.com' }, answers: [0,0,3,3,3,3], score: 24, profile: 'Aggressive', methodology: VERSION, consentAt: now, completedAt: now, acknowledgedAt: now };
  const save = await fetch(`${origin}/api/google-sheets/assessments`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(record) });
  assert.equal(save.status, 200);
  assert.equal((await save.json()).status, 'saved');
  assert.equal(appends, 1);
  const foreign = await fetch(`${origin}/api/google-sheets/assessments`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://other.example' }, body: JSON.stringify(record) });
  assert.equal(foreign.status, 403); assert.equal(appends, 1);
});

test('local relay refuses remote peers and leaves unrelated routes to Vite', async () => {
  const middleware = createLocalSheetsMiddleware({});
  let next = false, code = 0;
  const response = { writeHead(value) { code = value; }, end() {} };
  await middleware({ url: '/', headers: {} }, response, () => { next = true; });
  assert.equal(next, true);
  await middleware({ url: '/api/google-sheets/status', headers: { host: 'localhost:5173' }, socket: { remoteAddress: '192.168.1.2' } }, response, () => {});
  assert.equal(code, 403);
  code = 0;
  await middleware({ url: '/api/google-sheets/status', headers: { host: 'other.example' }, socket: { remoteAddress: '127.0.0.1' } }, response, () => {});
  assert.equal(code, 403);
});
