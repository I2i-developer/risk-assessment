import { evaluate, indiaDate, excelDate, answerText, VERSION, SHEETS_TAB_NAME } from '../src/model.js';

export const DESTINATION = Object.freeze({
  spreadsheetId: '1QeDRr1ZvtopKCCvuMf1oeJ33KWEAU3g0ByRYgdNifQ8',
  sheetName: SHEETS_TAB_NAME,
});
const MAX_BYTES = 12000;
const encoder = new TextEncoder();
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
export function isConfigured(env) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(env.SHEETS_WEB_APP_URL || '') &&
    typeof env.SHEETS_SIGNING_SECRET === 'string' && env.SHEETS_SIGNING_SECRET.length >= 32;
}
export function validateAssessment(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid assessment.');
  if (typeof raw.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw.id)) throw new Error('Invalid assessment ID.');
  const name = typeof raw.client?.name === 'string' ? raw.client.name.trim() : '';
  const email = typeof raw.client?.email === 'string' ? raw.client.email.trim() : '';
  if (name.length < 2 || name.length > 120 || /[\x00-\x1f]/.test(name)) throw new Error('Enter a valid full name.');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  const result = evaluate(raw.answers);
  if (raw.score !== result.score || raw.profile !== result.profile.name || raw.methodology !== VERSION) throw new Error('The assessment changed. Please complete it again.');
  const times = ['consentAt', 'completedAt', 'acknowledgedAt'].map(k => {
    if (typeof raw[k] !== 'string' || !Number.isFinite(Date.parse(raw[k]))) throw new Error('Consent and acknowledgement are required.');
    return Date.parse(raw[k]);
  });
  if (times[0] > times[1] || times[1] > times[2] || times[2] > now.getTime() + 300000) throw new Error('Invalid assessment timestamps.');
  const assessedDate = indiaDate(new Date(times[1]));
  return {
    id: raw.id, client: { name, email }, answers: [...raw.answers],
    questionAnswers: raw.answers.map((a, i) => answerText(i, a)), score: result.score, profile: result.profile.name,
    assessedDate, dateSerial: excelDate(assessedDate),
    completedAt: new Date(times[1]).toISOString(), consentAt: new Date(times[0]).toISOString(),
    acknowledgedAt: new Date(times[2]).toISOString(), methodology: VERSION,
  };
}
export async function signEnvelope(payload, secret, now = Date.now()) {
  const timestamp = String(now);
  const serialized = JSON.stringify(payload);
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${serialized}`))), b => b.toString(16).padStart(2, '0')).join('');
  return { timestamp, payload: serialized, signature };
}
export async function invokeSheet(env, payload, fetcher = fetch) {
  const envelope = await signEnvelope({ ...payload, destination: DESTINATION }, env.SHEETS_SIGNING_SECRET);
  const response = await fetcher(env.SHEETS_WEB_APP_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(envelope),
    redirect: 'follow', signal: AbortSignal.timeout(25000),
  });
  let result;
  try { result = await response.json(); } catch { throw new Error('The Google connection did not return a valid response.'); }
  if (!response.ok || result?.status !== 'success') {
    const messages = {
      UNAUTHORIZED: 'Google rejected the signed request. Check that the app and Apps Script deployments match, then verify the signing secret.',
      DESTINATION_MISMATCH: 'The app and Apps Script target different Google Sheets destinations. Deploy matching versions of both.',
      SCHEMA_MISMATCH: 'The destination column headers need to be checked by Ideas2Invest.',
      SETUP_REQUIRED: 'Run setupRiskProfiler in the Google Apps Script project first.',
      CONFLICT: 'This assessment ID was already saved with different answers. Contact Ideas2Invest.',
      BUSY: 'Google Sheets is busy. Please retry this same assessment.',
    };
    throw new Error(messages[result?.code] || 'Google Sheets could not confirm the save. You may retry this assessment safely.');
  }
  if (result.spreadsheetId !== DESTINATION.spreadsheetId || result.sheetName !== DESTINATION.sheetName) throw new Error('The Google connection targets a different sheet.');
  return result;
}
export async function handleSheetsApi(request, env, fetcher = fetch, { requireSiteIdentity = true } = {}) {
  const path = new URL(request.url).pathname;
  if (!['/api/google-sheets/status', '/api/google-sheets/assessments'].includes(path)) return json({ status: 'error', message: 'Not found.' }, 404);
  if (requireSiteIdentity && !request.headers.get('oai-authenticated-user-id')) return json({ status: 'error', message: 'Sign in to use this profiler.' }, 401);
  if (path.endsWith('/status')) {
    if (request.method !== 'GET') return json({ status: 'error', message: 'Method not allowed.' }, 405);
    if (!isConfigured(env)) return json({ status: 'not_configured', sheetName: DESTINATION.sheetName });
    try {
      await invokeSheet(env, { action: 'probe' }, fetcher);
      return json({ status: 'ready', sheetName: DESTINATION.sheetName });
    } catch (error) { return json({ status: 'unavailable', sheetName: DESTINATION.sheetName, message: error.message }, 503); }
  }
  if (request.method !== 'POST') return json({ status: 'error', message: 'Method not allowed.' }, 405);
  const expectedOrigin = env.SITE_ORIGIN || new URL(request.url).origin;
  if (request.headers.get('Origin') !== expectedOrigin) return json({ status: 'error', message: 'Invalid request origin.' }, 403);
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return json({ status: 'error', message: 'JSON is required.' }, 415);
  if (!isConfigured(env)) return json({ status: 'error', message: 'Google Sheets is not connected yet. Your Excel download is still available.' }, 503);
  try {
    const reader = request.body?.getReader(); if (!reader) return json({ status: 'error', message: 'An assessment is required.' }, 400);
    const chunks = []; let size = 0;
    while (true) {
      const part = await reader.read(); if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); return json({ status: 'error', message: 'Assessment is too large.' }, 413); }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size); let offset = 0; for (const c of chunks) { bytes.set(c, offset); offset += c.length; }
    let record;
    try { record = validateAssessment(JSON.parse(new TextDecoder().decode(bytes))); }
    catch (error) { return json({ status: 'error', message: error.message }, 400); }
    const result = await invokeSheet(env, { action: 'append', record }, fetcher);
    if (!Number.isInteger(result.row) || result.row < 2 || result.assessmentId !== record.id) throw new Error('Google Sheets did not confirm the saved row.');
    return json({ status: 'saved', assessmentId: record.id, row: result.row, duplicate: result.duplicate === true, sheetName: DESTINATION.sheetName });
  } catch (error) {
    // Do not log assessment details or the signing secret.
    return json({ status: 'error', message: error.message || 'The save could not be confirmed. Please retry.' }, 502);
  }
}
