import { Readable } from 'node:stream';
import { handleSheetsApi } from './sheets-api.js';

// Development/preview only. Production continues to require Sites identity.
export function createLocalSheetsMiddleware(env, handler = handleSheetsApi) {
  return async (req, res, next) => {
    if (!req.url?.startsWith('/api/google-sheets/')) return next();
    const host = req.headers.host || '';
    const localHost = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host);
    const localPeer = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    if (!localHost || !localPeer) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'error', message: 'Local Google Sheets access requires a loopback connection.' }));
      return;
    }
    try {
      const origin = `http://${host}`;
      const headers = new Headers({ 'oai-authenticated-user-id': 'local-development' });
      for (const key of ['content-type', 'origin']) {
        if (typeof req.headers[key] === 'string') headers.set(key, req.headers[key]);
      }
      const request = new Request(new URL(req.url, origin), {
        method: req.method, headers,
        ...(!['GET', 'HEAD'].includes(req.method) ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
      });
      const result = await handler(request, { ...env, SITE_ORIGIN: origin });
      res.writeHead(result.status, Object.fromEntries(result.headers));
      res.end(Buffer.from(await result.arrayBuffer()));
    } catch {
      res.writeHead(502, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ status: 'error', message: 'The local Google Sheets server could not complete the request. Retry this assessment.' }));
    }
  };
}
