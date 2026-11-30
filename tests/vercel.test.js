import test from 'node:test';
import assert from 'node:assert/strict';
import { handleVercelSheets } from '../server/vercel-sheets.js';
import { DESTINATION, handleSheetsApi } from '../server/sheets-api.js';
import { VERSION } from '../src/model.js';
import statusFunction from '../api/google-sheets/status.js';
import saveFunction from '../api/google-sheets/assessments.js';

const origin = 'https://profiler.example';
const env = { SITE_ORIGIN: origin, SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/testDeployment/exec', SHEETS_SIGNING_SECRET: 'test-only-vercel-signing-secret-with-more-than-32-characters' };
const request = (path, body, headers = {}) => new Request(`${origin}/api/google-sheets/${path}`, {
  method: body ? 'POST' : 'GET', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, ...(body ? { body: JSON.stringify(body) } : {}),
});

test('Vercel exposes Node web handlers and requires its own origin configuration', async () => {
  assert.equal(typeof statusFunction.fetch, 'function'); assert.equal(typeof saveFunction.fetch, 'function');
  for (const SITE_ORIGIN of [undefined, 'http://profiler.example', 'https://profiler.example/path']) {
    let calls = 0;
    const response = await handleVercelSheets(request('status'), { ...env, SITE_ORIGIN }, () => { calls++; });
    assert.equal(response.status, 503); assert.match((await response.json()).message, /Set SITE_ORIGIN/); assert.equal(calls, 0);
  }
});

test('Vercel checks Google status without Sites identity while Sites remains protected', async () => {
  const response = await handleVercelSheets(request('status'), env, async (_url, options) => {
    const envelope = JSON.parse(options.body);
    assert.equal(JSON.parse(envelope.payload).action, 'probe'); assert.equal(envelope.signature.length, 64);
    return Response.json({ status: 'success', ...DESTINATION });
  });
  assert.equal((await response.json()).status, 'ready');
  assert.equal((await handleSheetsApi(request('status'), env)).status, 401);
});

test('Vercel saves acknowledged client forms and rejects foreign origins, tampered scores and oversized bodies', async () => {
  const now = new Date().toISOString();
  const record = { id: 'd575cf86-81c1-4365-8300-7efb2f36ae51', client: { name: 'Example Investor', email: 'example@example.com' }, answers: [0,0,3,3,3,3], score: 24, profile: 'Aggressive', methodology: VERSION, consentAt: now, completedAt: now, acknowledgedAt: now };
  let calls = 0;
  const provider = async (_url, options) => {
    calls++;
    const payload = JSON.parse(JSON.parse(options.body).payload);
    assert.deepEqual(payload.destination, DESTINATION); assert.equal(payload.record.score, 24);
    return Response.json({ status: 'success', ...DESTINATION, row: 9, assessmentId: record.id });
  };
  const saved = await handleVercelSheets(request('assessments', record), env, provider);
  assert.equal(saved.status, 200); assert.equal((await saved.json()).status, 'saved');
  assert.equal((await handleVercelSheets(request('assessments', record, { Origin: 'https://other.example' }), env, provider)).status, 403);
  assert.equal((await handleVercelSheets(request('assessments', { ...record, score: 6 }), env, provider)).status, 400);
  assert.equal((await handleVercelSheets(request('assessments', { ...record, extra: 'x'.repeat(13000) }), env, provider)).status, 413);
  assert.equal(calls, 1);
});
