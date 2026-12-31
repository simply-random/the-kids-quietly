import { useEffect, useState } from 'react';
import { zh } from './locales/zh';

export const LANGUAGE_KEY = 'the-kids-quietly-language';

export type Lang = 'en' | 'zh';

/** `tag` is used for the page, for speech and for dates. Each name is written in its own language. */
export const LANGUAGES: readonly { id: Lang; name: string; tag: string }[] = [
  { id: 'en', name: 'English', tag: 'en-US' },
  { id: 'zh', name: '简体中文', tag: 'zh-CN' },
];

/**
 * Every text in the app, in English. zh.ts sets the list; a new language is typed as
 * Record<TextKey, string>, so the type check names anything it leaves out.
 */
export type TextKey = keyof typeof zh;

const TEXTS: Record<Exclude<Lang, 'en'>, Record<TextKey, string>> = { zh };

function readLang(): Lang {
  // Tests run without a page, and always in English.
  if (typeof document === 'undefined') return 'en';
  try {
    const saved = LANGUAGES.find((l) => l.id === localStorage.getItem(LANGUAGE_KEY));
    if (saved) return saved.id;
  } catch {
    // fall through to the device's language
  }
  return LANGUAGES.find((l) => navigator.language?.toLowerCase().split('-')[0] === l.id)?.id ?? 'en';
}

let current: Lang = readLang();

export const getLang = (): Lang => current;
export const langTag = (lang: Lang = current): string => LANGUAGES.find((l) => l.id === lang)!.tag;

function applyLang(): void {
  if (typeof document !== 'undefined') document.documentElement.lang = langTag();
}
applyLang();

export function setLang(lang: Lang): void {
  current = lang;
  applyLang();
  try {
    localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('tkq-language-changed'));
}

/** Re-renders a page when the language changes, here or in another tab. */
export function useLang(): Lang {
  const [lang, set] = useState(current);
  useEffect(() => {
    const changed = () => set(current);
    const stored = (e: StorageEvent) => {
      if (e.key !== LANGUAGE_KEY) return;
      current = readLang();
      applyLang();
      set(current);
    };
    window.addEventListener('tkq-language-changed', changed);
    window.addEventListener('storage', stored);
    return () => {
      window.removeEventListener('tkq-language-changed', changed);
      window.removeEventListener('storage', stored);
    };
  }, []);
  return lang;
}

/** The text in the current language, with {name} replaced from `vars`. */
export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  const text: string = current === 'en' ? key : TEXTS[current][key];
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

/** For text that comes from a list, such as a game's name. Anything unknown is shown as it is. */
export function tx(text: string): string {
  return current !== 'en' && Object.hasOwn(TEXTS[current], text) ? TEXTS[current][text as TextKey] : text;
}

export const joinList = (items: readonly string[]): string => items.join(current === 'zh' ? '、' : ', ');
