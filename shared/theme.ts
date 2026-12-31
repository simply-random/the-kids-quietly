import { useEffect, useState } from 'react';

const THEME_KEY = 'the-kids-quietly-theme';

export type ThemeMode = 'paper' | 'bedtime' | 'auto';

export function getThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'paper' || raw === 'bedtime' || raw === 'auto') return raw;
    return 'paper';
  } catch {
    return 'paper';
  }
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = mode === 'auto' ? (prefersDark ? 'bedtime' : 'paper') : mode;
  document.documentElement.dataset.theme = resolved;
}

export function useTheme(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setModeState] = useState<ThemeMode>(() => getThemeMode());

  useEffect(() => {
    applyTheme(mode);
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
