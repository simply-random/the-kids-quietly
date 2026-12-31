import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { flexGapFallback, oldBrowsers } from './vite.compat';
import { earlyTheme, pageOutput } from './vite.shared';

export default defineConfig({
  base: process.env.VITE_HUB_BASE_PATH || '/',
  root: path.resolve(process.cwd(), 'hub'),
  publicDir: path.resolve(process.cwd(), 'hub/public'),
  plugins: [react(), earlyTheme(), oldBrowsers()],
  css: { postcss: { plugins: [flexGapFallback] } },
  build: {
    outDir: path.resolve(process.cwd(), 'dist-hub'),
    emptyOutDir: true,
    rollupOptions: { output: pageOutput() },
  },
  server: {
    port: 5290,
    host: true,
  },
});
