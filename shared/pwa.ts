/** The one sw.js sits at the Hub root, so games (one folder down) register it from '../'. */
export function registerOfflineSW(page: 'hub' | 'game'): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;

  const root = page === 'game' ? '../' : './';
  const register = () => {
    navigator.serviceWorker.register(`${root}sw.js`, { scope: root }).catch(() => {
      // Ignore registration failures (e.g. standalone build without Hub sw.js)
    });
  };

  // When an update arrives while the home page is showing, show it straight away.
  if (page === 'hub' && navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        if (!document.querySelector('dialog[open]')) window.location.reload();
      },
      { once: true },
    );
  }

  // This runs from a React effect, often after the load event has already fired.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/** Going Back can bring a page back exactly as it was left, with old stickers, levels and theme. */
export function reloadWhenRestored(): void {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
  });
}
