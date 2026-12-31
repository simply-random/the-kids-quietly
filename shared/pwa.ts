export function registerOfflineSW(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;

  const register = () => {
    const base = import.meta.env.BASE_URL || '/';
    const segments = base.split('/').filter(Boolean);
    const knownGames = new Set(['patterns', 'numbers', 'shapes', 'memory', 'echo']);
    const inGameSubpath = segments.length > 0 && knownGames.has(segments[segments.length - 1]);
    const swUrl = inGameSubpath ? '../sw.js' : './sw.js';
    const scope = inGameSubpath ? '../' : './';

    navigator.serviceWorker.register(swUrl, { scope }).catch(() => {
      // Ignore registration failures in dev/standalone preview
    });
  };

  // This runs from a React effect, often after the load event has already fired.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
