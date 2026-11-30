import { handleSheetsApi } from './sheets-api.js';

export function handleVercelSheets(request, env, fetcher = fetch) {
  let origin;
  try {
    const url = new URL(env.SITE_ORIGIN);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
    origin = url.origin;
  } catch {
    return Response.json({ status: 'unavailable', message: 'Set SITE_ORIGIN in Vercel to the exact HTTPS address of this profiler, then redeploy.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  // The standalone Vercel client form accepts acknowledged public submissions.
  // Its origin, body size, answers and Google signature are checked server-side.
  // Sites retains its own identity requirement through the default handler option.
  return handleSheetsApi(request, { ...env, SITE_ORIGIN: origin }, fetcher, { requireSiteIdentity: false });
}
