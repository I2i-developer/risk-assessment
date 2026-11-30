import { build } from 'vite';

// Vercel serves these files and discovers Node functions from root api/.
await build({ build: { outDir: 'dist/client', emptyOutDir: true } });
