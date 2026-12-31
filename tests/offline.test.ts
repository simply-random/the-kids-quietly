import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildServiceWorkerSource, CACHE_PREFIX } from '../scripts/sw_template.mjs';
import { registerOfflineSW } from '../shared/pwa';

type Handler = (event: { waitUntil: (p: Promise<unknown>) => void }) => void;

async function activate(cacheNames: string[], version: string): Promise<string[]> {
  const names = new Set(cacheNames);
  const handlers: Record<string, Handler> = {};
  const self = {
    addEventListener: (type: string, fn: Handler) => {
      handlers[type] = fn;
    },
    clients: { claim: async () => {} },
  };
  const caches = {
    keys: async () => [...names],
    delete: async (k: string) => names.delete(k),
  };
  const source = buildServiceWorkerSource({ version, precacheUrls: ['/'], hubBase: '/' });
  new Function('self', 'caches', source)(self, caches);
  let done: Promise<unknown> = Promise.resolve();
  handlers.activate({ waitUntil: (p) => (done = p) });
  await done;
  return [...names];
}

describe('Offline service worker', () => {
  it('clears its own old caches but never another app on the same origin', async () => {
    const left = await activate(
      [`${CACHE_PREFIX}old`, `${CACHE_PREFIX}new`, 'the-games-briefly-abc'],
      'new',
    );
    expect(left).toEqual([`${CACHE_PREFIX}new`, 'the-games-briefly-abc']);
  });
});

describe('Offline requests', () => {
  function load(cached: unknown) {
    const handlers: Record<string, (event: Record<string, unknown>) => void> = {};
    const self = {
      addEventListener: (type: string, fn: (event: Record<string, unknown>) => void) => {
        handlers[type] = fn;
      },
      skipWaiting: async () => {},
      location: { origin: 'https://x.test' },
    };
    const addAll = vi.fn(async (_requests: { url: string; cache: string }[]) => {});
    const caches = { open: async () => ({ addAll, put: async () => {} }), match: async () => cached };
    const fetchMock = vi.fn(async () => ({ ok: false }));
    const FakeRequest = class {
      cache: string;
      constructor(
        public url: string,
        init: { cache: string },
      ) {
        this.cache = init.cache;
      }
    };
    const source = buildServiceWorkerSource({ version: 'v', precacheUrls: ['/', '/a.js'], hubBase: '/' });
    new Function('self', 'caches', 'fetch', 'Request', source)(self, caches, fetchMock, FakeRequest);
    return { handlers, addAll, fetchMock };
  }

  it('installs fresh copies, not ones the browser kept from the last version', async () => {
    const { handlers, addAll } = load(undefined);
    let done: unknown;
    handlers.install({ waitUntil: (p: unknown) => (done = p) });
    await done;
    expect(addAll.mock.calls[0][0].map((r) => [r.url, r.cache])).toEqual([
      ['/', 'reload'],
      ['/a.js', 'reload'],
    ]);
  });

  it('answers from its own version without replacing files behind it', async () => {
    const page = { page: true };
    const { handlers, fetchMock } = load(page);
    let answer: unknown;
    handlers.fetch({
      request: { method: 'GET', url: 'https://x.test/', mode: 'navigate' },
      respondWith: (p: unknown) => (answer = p),
    });
    expect(await answer).toBe(page);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Offline registration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function setup(readyState: string, page: 'hub' | 'game' = 'hub') {
    vi.stubEnv('DEV', false);
    const register = vi.fn(async () => ({}));
    const addEventListener = vi.fn();
    vi.stubGlobal('navigator', { serviceWorker: { register } });
    vi.stubGlobal('window', { addEventListener });
    vi.stubGlobal('document', { readyState });
    registerOfflineSW(page);
    return { register, addEventListener };
  }

  it('registers straight away when the page has already loaded', () => {
    expect(setup('complete').register).toHaveBeenCalledTimes(1);
  });

  it('points games at the shared worker one folder up', () => {
    expect(setup('complete', 'game').register).toHaveBeenCalledWith('../sw.js', { scope: '../' });
  });

  it('waits for the load event when the page is still loading', () => {
    const { register, addEventListener } = setup('interactive');
    expect(register).not.toHaveBeenCalled();
    addEventListener.mock.calls[0][1]();
    expect(register).toHaveBeenCalledTimes(1);
  });
});
