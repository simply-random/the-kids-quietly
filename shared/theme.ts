import { useEffect, useState } from 'react';

export const THEME_KEY = 'the-kids-quietly-theme';

export type ThemeMode = 'paper' | 'bedtime' | 'eink' | 'auto';

export function isKindleOrEink(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Kindle|Silk|KFT|KFAP|KFAR|KFAS|KFJ|KFS|KFW|E-Ink/i.test(ua)) {
    return true;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    if (window.matchMedia('(monochrome)').matches) return true;
  }
  return false;
}

export function getThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'paper' || raw === 'bedtime' || raw === 'eink' || raw === 'auto') return raw;
    return isKindleOrEink() ? 'eink' : 'paper';
  } catch {
    return isKindleOrEink() ? 'eink' : 'paper';
  }
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  let resolved: 'paper' | 'bedtime' | 'eink';
  if (mode === 'auto') {
    if (isKindleOrEink()) {
      resolved = 'eink';
    } else {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolved = prefersDark ? 'bedtime' : 'paper';
    }
  } else {
    resolved = mode;
  }
  document.documentElement.dataset.theme = resolved;

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
  }
  meta.content = { paper: '#fbf8f3', bedtime: '#1b1d24', eink: '#ffffff' }[resolved];
}

export function useTheme(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setModeState] = useState<ThemeMode>(() => getThemeMode());

  useEffect(() => {
    applyTheme(mode);
    if (mode !== 'auto') return;
    // Follow the device when it switches between light and dark.
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => applyTheme('auto');
    dark.addEventListener('change', update);
    return () => dark.removeEventListener('change', update);
  }, [mode]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
    applyTheme(next);
  };

  return [mode, setMode];
}
