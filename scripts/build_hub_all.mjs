import { execFile, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { buildServiceWorkerSource } from './sw_template.mjs';

const GAMES = [
  { id: 'patterns', config: 'vite.patterns.config.ts' },
  { id: 'numbers', config: 'vite.numbers.config.ts' },
  { id: 'shapes', config: 'vite.shapes.config.ts' },
  { id: 'memory', config: 'vite.memory.config.ts' },
  { id: 'echo', config: 'vite.echo.config.ts' },
  { id: 'letters', config: 'vite.letters.config.ts' },
  { id: 'clock', config: 'vite.clock.config.ts' },
  { id: 'chinese', config: 'vite.chinese.config.ts' },
  { id: 'sorting', config: 'vite.sorting.config.ts' },
  { id: 'talk', config: 'vite.talk.config.ts' },
  { id: 'measure', config: 'vite.measure.config.ts' },
  { id: 'shop', config: 'vite.shop.config.ts' },
  { id: 'story', config: 'vite.story.config.ts' },
  { id: 'draw', config: 'vite.draw.config.ts' },
  { id: 'paint', config: 'vite.paint.config.ts' },
  { id: 'board', config: 'vite.board.config.ts' },
];

// Run Vite's own script with Node: Windows refuses to spawn npx.cmd without a shell.
const viteBin = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const rawBase = process.env.VITE_HUB_BASE_PATH || '/';
const hubBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

console.log(`Building The Kids, Quietly Hub root (base=${hubBase}) -> dist-hub/`);
execFileSync(process.execPath, [viteBin, 'build', '--config', 'vite.hub.config.ts'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_HUB_BASE_PATH: hubBase },
});

// A few at a time: each one also makes a copy for old browsers, which is slow.
const waiting = [...GAMES];
async function buildNext() {
  for (let game = waiting.shift(); game; game = waiting.shift()) {
    const { stdout, stderr } = await promisify(execFile)(
      process.execPath,
      [viteBin, 'build', '--config', game.config],
      { env: { ...process.env, VITE_HUB_BASE_PATH: hubBase } },
    );
    console.log(`Built ${hubBase}${game.id}/ -> dist-hub/${game.id}/\n${stdout}${stderr}`);
  }
}
await Promise.all(Array.from({ length: 4 }, buildNext));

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
// The copy for old browsers stays out: every device would download it, and hardly any would use it.
const relFiles = walkFiles(distRoot, distRoot)
  .filter((f) => !/-legacy-[^/]*\.js$/.test(f))
  .sort();
const precacheUrls = [
  hubBase,
  ...GAMES.map((g) => `${hubBase}${g.id}/`),
  ...relFiles.map((f) => `${hubBase}${f}`),
];
// All pages should load one copy of React; two would mean the builds have drifted apart.
const reactFiles = relFiles.filter((f) => f.includes('react-vendor-'));
if (reactFiles.length !== 1) {
  throw new Error(`Expected one shared copy of React, found: ${reactFiles.join(', ') || 'none'}`);
}
const uniqueUrls = [...new Set(precacheUrls)];
const versionHash = crypto
  .createHash('sha256')
  .update(uniqueUrls.join('\n'))
  .digest('hex')
  .slice(0, 10);

const swSource = buildServiceWorkerSource({ version: versionHash, precacheUrls: uniqueUrls, hubBase });

fs.writeFileSync(path.join(distRoot, 'sw.js'), swSource);
console.log(`Generated offline Service Worker dist-hub/sw.js (${uniqueUrls.length} cached URLs, cache=${versionHash})`);
console.log('Unified The Kids, Quietly Hub bundle built cleanly in dist-hub/');
