import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const GAMES = [
  { id: 'patterns', config: 'vite.patterns.config.ts' },
  { id: 'numbers', config: 'vite.numbers.config.ts' },
  { id: 'shapes', config: 'vite.shapes.config.ts' },
  { id: 'memory', config: 'vite.memory.config.ts' },
  { id: 'echo', config: 'vite.echo.config.ts' },
];

const viteBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const rawBase = process.env.VITE_HUB_BASE_PATH || '/';
const hubBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

console.log(`Building The Kids, Quietly Hub root (base=${hubBase}) -> dist-hub/`);
execFileSync(viteBin, ['vite', 'build', '--config', 'vite.hub.config.ts'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_HUB_BASE_PATH: hubBase },
});

for (const game of GAMES) {
  const gameBase = `${hubBase}${game.id}/`;
  console.log(`Building ${gameBase} -> dist-hub/${game.id}/`);
  execFileSync(viteBin, ['vite', 'build', '--config', game.config], {
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_BASE_PATH: gameBase,
      VITE_OUT_DIR: `dist-hub/${game.id}`,
    },
  });
}

function walkFiles(dir, rootDir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, rootDir));
    } else if (entry.name !== 'sw.js') {
      const rel = path.relative(rootDir, full).split(path.sep).join('/');
      out.push(rel);
    }
  }
  return out;
}

const distRoot = path.resolve(process.cwd(), 'dist-hub');
const relFiles = walkFiles(distRoot, distRoot).sort();
const precacheUrls = [
  hubBase,
  ...GAMES.map((g) => `${hubBase}${g.id}/`),
  ...relFiles.map((f) => `${hubBase}${f}`),
];
const uniqueUrls = [...new Set(precacheUrls)];
const versionHash = crypto
  .createHash('sha256')
  .update(uniqueUrls.join('\n'))
  .digest('hex')
  .slice(0, 10);

const swSource = `// Auto-generated offline Service Worker for The Kids, Quietly
const CACHE_NAME = 'the-kids-quietly-${versionHash}';
const PRECACHE_URLS = ${JSON.stringify(uniqueUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);

      if (cached) return cached;
      if (event.request.mode === 'navigate') {
        const dirUrl = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname + '/index.html';
        return fetchPromise.then((res) => res || caches.match(dirUrl) || caches.match('${hubBase}index.html'));
      }
      return fetchPromise;
    })
  );
});
`;

fs.writeFileSync(path.join(distRoot, 'sw.js'), swSource);
console.log(`Generated offline Service Worker dist-hub/sw.js (${uniqueUrls.length} cached URLs, cache=${versionHash})`);
console.log('Unified The Kids, Quietly Hub bundle built cleanly in dist-hub/');
