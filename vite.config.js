import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { readFile } from 'node:fs/promises';
import { createLocalSheetsMiddleware } from './server/local-sheets.js';

export default defineConfig(async ({ mode }) => {
  const settings = loadEnv(mode, process.cwd(), '');
  let localSecret = '';
  try {
    const local = await readFile('.local/google-sheets.env', 'utf8');
    localSecret = local.match(/^RISK_PROFILER_SECRET=([^\r\n]+)$/m)?.[1].trim() || '';
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const env = {
    SHEETS_WEB_APP_URL: settings.SHEETS_WEB_APP_URL || '',
    SHEETS_SIGNING_SECRET: settings.SHEETS_SIGNING_SECRET || localSecret,
  };
  const sheetsPlugin = {
    name: 'local-google-sheets-api',
    configureServer(server) { server.middlewares.use(createLocalSheetsMiddleware(env)); },
    configurePreviewServer(server) { server.middlewares.use(createLocalSheetsMiddleware(env)); },
  };
  return { plugins: [tailwindcss(), sheetsPlugin], server: { host: '127.0.0.1' }, preview: { host: '127.0.0.1' } };
});
