import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackup, parseBackup } from '../shared/backup';
import { DEFAULT_ROUND_LIMIT, getActiveProfile, loadProfileStore, PROFILES_KEY, saveProfileStore } from '../shared/profiles';
import { incrementSessionRound, isSessionLimitReached, resetSession, SESSION_BREAK_MS } from '../shared/session';

const storage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('localStorage', storage());
  vi.stubGlobal('sessionStorage', storage());
  vi.stubGlobal('window', new EventTarget());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const limitFor = (saved: object) => {
  localStorage.setItem(PROFILES_KEY, JSON.stringify({ activeId: 'a', profiles: [{ id: 'a', stage: 'early', ...saved }] }));
  return getActiveProfile().sessionRoundLimit;
};

describe('Calm ending', () => {
  it('is on for new children and for those whose limit was never chosen', () => {
    expect(getActiveProfile().sessionRoundLimit).toBe(DEFAULT_ROUND_LIMIT);
    expect(limitFor({})).toBe(DEFAULT_ROUND_LIMIT);
    expect(limitFor({ sessionRoundLimit: 0 })).toBe(DEFAULT_ROUND_LIMIT);
  });

  it('keeps what a grown-up chose, through a backup too', () => {
    expect(limitFor({ sessionRoundLimit: 8 })).toBe(8);
    expect(limitFor({ sessionRoundLimit: 0, limitChosen: true })).toBe(0);
    saveProfileStore(loadProfileStore());
    const restored = parseBackup(JSON.stringify(createBackup()))!.profiles;
    localStorage.setItem(PROFILES_KEY, JSON.stringify(restored));
    expect(getActiveProfile().sessionRoundLimit).toBe(0);
  });

  it('comes after five rounds and lifts after an hour away, counted from the last round', () => {
    for (let i = 0; i < 5; i++) {
      expect(isSessionLimitReached('a', 5)).toBe(false);
      vi.advanceTimersByTime(SESSION_BREAK_MS / 2);
      incrementSessionRound('a');
    }
    vi.advanceTimersByTime(SESSION_BREAK_MS - 1);
    expect(isSessionLimitReached('a', 5)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(isSessionLimitReached('a', 5)).toBe(false);
    incrementSessionRound('a');
    expect(isSessionLimitReached('a', 1)).toBe(true);
    resetSession('a');
    expect(isSessionLimitReached('a', 1)).toBe(false);
  });
});
