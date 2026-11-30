import { build as buildClient } from 'vite';
import { build as bundleWorker } from 'esbuild';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import './build-apps-script.mjs';

await buildClient({ build: { outDir: 'dist/client', emptyOutDir: true } });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const assets = {};
async function visit(dir, prefix = '') {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const key = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) await visit(path.join(dir, entry.name), key);
    else assets[key] = { type: types[path.extname(entry.name)] || 'application/octet-stream', data: (await readFile(path.join(dir, entry.name))).toString('base64') };
  }
}
await visit('dist/client');
const source = `import { handleSheetsApi } from './server/sheets-api.js';
const assets = ${JSON.stringify(assets)};
export default { async fetch(request, env) {
 const url = new URL(request.url);
 if(url.pathname.startsWith('/api/')) return handleSheetsApi(request, env);
 if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405});
 const asset=assets[url.pathname==='/'?'/index.html':url.pathname];
 if(!asset) return new Response('Not found',{status:404});
 const body=request.method==='HEAD'?null:Uint8Array.from(atob(asset.data),x=>x.charCodeAt(0));
 return new Response(body,{headers:{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Cache-Control':url.pathname.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'}});
}};`;
await mkdir('dist/server', { recursive: true });
await bundleWorker({ stdin: { contents: source, resolveDir: process.cwd(), sourcefile: 'site-worker.js' }, outfile: 'dist/server/index.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true });
const manifest = JSON.parse(await readFile('.openai/hosting.json', 'utf8'));
if (manifest.static) throw new Error('The Google Sheets integration needs Worker hosting; remove static from the source manifest.');
await mkdir('dist/.openai', { recursive: true });
await writeFile('dist/.openai/hosting.json', JSON.stringify(manifest, null, 2));
console.log('Built frontend assets and Google Sheets server endpoint.');
