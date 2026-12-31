/** Every cache this app creates starts with this; sibling apps share the same origin. */
export const CACHE_PREFIX = 'the-kids-quietly-';

/** Source of the generated offline service worker. */
export function buildServiceWorkerSource({ version, precacheUrls, hubBase }) {
  return `// Auto-generated offline Service Worker for The Kids, Quietly
const CACHE_PREFIX = '${CACHE_PREFIX}';
const CACHE_NAME = CACHE_PREFIX + '${version}';
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // 'reload' skips the browser's own cache, which could hand back pages from the previous version.
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Only clear this app's own old caches: other apps on this origin keep theirs here too.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ignoreVary: hosts that send "Vary: Origin" would otherwise make cached scripts miss offline.
function fromCache(request) {
  return caches.match(request, { cacheName: CACHE_NAME, ignoreSearch: true, ignoreVary: true });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fromCache(event.request).then((cached) => {
      // Each version's files are cached together at install, so never mix in newer ones here.
      if (cached) return cached;
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => undefined);

      if (event.request.mode === 'navigate') {
        const dirUrl = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname + '/index.html';
        return fetchPromise
          .then((res) => res || fromCache(dirUrl))
          .then((res) => res || fromCache('${hubBase}index.html'))
          .then((res) => res || Response.error());
      }
      return fetchPromise.then((res) => res || Response.error());
    })
  );
});
`;
}
