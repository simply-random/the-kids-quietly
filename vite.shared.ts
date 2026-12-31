import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { flexGapFallback, oldBrowsers } from './vite.compat';

/** Sets the dark theme before the first paint, so bedtime pages never flash white. theme.ts does the rest. */
export function earlyTheme(): Plugin {
  return {
    name: 'early-theme',
    transformIndexHtml: () => [
      {
        tag: 'script',
        injectTo: 'head-prepend',
        children: `try{var t=localStorage.getItem('the-kids-quietly-theme');if(t==='bedtime'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.dataset.theme='bedtime'}catch(e){}`,
      },
    ],
  };
}

export function createGameViteConfig(gameId: string, port: number) {
  return defineConfig({
    base: process.env.VITE_BASE_PATH || '/',
    root: path.resolve(process.cwd(), `games/${gameId}`),
    publicDir: path.resolve(process.cwd(), `games/${gameId}/public`),
    plugins: [react(), earlyTheme(), oldBrowsers()],
    css: { postcss: { plugins: [flexGapFallback] } },
    build: {
      outDir: process.env.VITE_OUT_DIR
        ? path.resolve(process.cwd(), process.env.VITE_OUT_DIR)
        : path.resolve(process.cwd(), `dist-${gameId}`),
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      port,
      host: true,
    },
  });
}
