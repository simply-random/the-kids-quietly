import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export function createGameViteConfig(gameId: string, port: number) {
  return defineConfig({
    base: process.env.VITE_BASE_PATH || '/',
    root: path.resolve(process.cwd(), `games/${gameId}`),
    publicDir: path.resolve(process.cwd(), `games/${gameId}/public`),
    plugins: [react()],
    build: {
      target: 'es2020',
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
