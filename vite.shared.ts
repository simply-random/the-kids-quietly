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

/** Files that come out the same for every page, so all pages can load one copy. */
const SHARED_FILES = ['react-vendor', 'polyfills'];

/**
 * Splits React into its own file, and names the files so that every page of the Hub build uses the same copy:
 * shared ones go in `assets/`, the page's own in `<ownDir>assets/`. Names carry a hash of the contents, so
 * pages that ever needed different versions would simply get two files.
 */
export function pageOutput(ownDir = '') {
  const file = ({ name }: { name: string }) =>
    `${SHARED_FILES.includes(name) ? '' : ownDir}assets/[name]-[hash].js`;
  return {
    entryFileNames: file,
    chunkFileNames: file,
    assetFileNames: `${ownDir}assets/[name]-[hash][extname]`,
    manualChunks(id: string) {
      if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
        return 'react-vendor';
      }
      return undefined;
    },
  };
}

export function createGameViteConfig(gameId: string, port: number) {
  // Set by scripts/build_hub_all.mjs: build into dist-hub/<game>/, next to the other pages.
  const hubBase = process.env.VITE_HUB_BASE_PATH;
  const gameRoot = path.resolve(process.cwd(), `games/${gameId}`);
  return defineConfig({
    base: hubBase || '/',
    // One folder up for the Hub build, which makes the page come out as <game>/index.html.
    root: hubBase ? path.dirname(gameRoot) : gameRoot,
    publicDir: hubBase ? false : path.join(gameRoot, 'public'),
    plugins: [react(), earlyTheme(), oldBrowsers()],
    css: { postcss: { plugins: [flexGapFallback] } },
    build: {
      outDir: path.resolve(process.cwd(), hubBase ? 'dist-hub' : `dist-${gameId}`),
      emptyOutDir: !hubBase,
      rollupOptions: {
        input: path.join(gameRoot, 'index.html'),
        output: pageOutput(hubBase ? `${gameId}/` : ''),
      },
    },
    server: {
      port,
      host: true,
    },
  });
}
