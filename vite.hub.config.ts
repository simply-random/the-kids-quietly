import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_HUB_BASE_PATH || '/',
  root: path.resolve(process.cwd(), 'hub'),
  publicDir: path.resolve(process.cwd(), 'hub/public'),
  plugins: [react()],
  build: {
    target: 'es2020',
    outDir: path.resolve(process.cwd(), 'dist-hub'),
    emptyOutDir: true,
  },
  server: {
    port: 5290,
    host: true,
  },
});
