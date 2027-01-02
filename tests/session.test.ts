import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackup, parseBackup } from '../shared/backup';
import { DEFAULT_ROUND_LIMIT, getActiveProfile, loadProfileStore, PROFILES_KEY, saveProfileStore } from '../shared/profiles';
import {
  addPlayTime,
  incrementSessionRound,
  isSessionLimitReached,
  isSessionOver,
  isTimeUp,
  LAST_ROUND_MS,
  minutesLeft,
  resetSession,
  SESSION_BREAK_MS,
} from '../shared/session';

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

describe('Time limit', () => {
  const MINUTE = 60_000;

  it('is off until a grown-up picks one, and is kept through a backup', () => {
    limitFor({});
    expect(getActiveProfile().sessionMinutes).toBe(0);
    limitFor({ sessionMinutes: 15 });
    expect(parseBackup(JSON.stringify(createBackup()))!.profiles.profiles[0].sessionMinutes).toBe(15);
    expect(isTimeUp('a', 0)).toBe(false);
  });

  it('lets a round that has started be finished', () => {
    addPlayTime('a', 9 * MINUTE);
    incrementSessionRound('a');
    expect(minutesLeft('a', 10)).toBe(1);
    addPlayTime('a', MINUTE);
    expect(minutesLeft('a', 10)).toBe(0);
    expect(isTimeUp('a', 10)).toBe(false);
    incrementSessionRound('a');
    expect(isTimeUp('a', 10)).toBe(true);
  });

  it('is one session for all games: none can be opened once it is over', () => {
    const child = { id: 'a', sessionMinutes: 10, sessionRoundLimit: 5 };
    for (let i = 0; i < 6; i++) incrementSessionRound('a');
    addPlayTime('a', 10 * MINUTE - 1);
    expect(isSessionOver(child)).toBe(false);
    addPlayTime('a', 1);
    expect(isTimeUp('a', 10)).toBe(false);
    expect(isSessionOver(child)).toBe(true);
    expect(isSessionOver({ ...child, sessionMinutes: 0 })).toBe(true);
    expect(isSessionOver({ ...child, sessionMinutes: 0, sessionRoundLimit: 0 })).toBe(false);
  });

  it('does not wait for ever for a round, or at all where there are none', () => {
    addPlayTime('a', 10 * MINUTE);
    expect(isTimeUp('a', 10, false)).toBe(true);
    addPlayTime('a', LAST_ROUND_MS - 1);
    expect(isTimeUp('a', 10)).toBe(false);
    addPlayTime('a', 1);
    expect(isTimeUp('a', 10)).toBe(true);
  });

  it('is counted for each child, and starts again after a break or when a grown-up says so', () => {
    addPlayTime('a', 20 * MINUTE);
    addPlayTime('b', 4 * MINUTE);
    expect([minutesLeft('a', 10), minutesLeft('b', 10)]).toEqual([0, 6]);
    resetSession('a');
    expect([minutesLeft('a', 10), minutesLeft('b', 10)]).toEqual([10, 6]);
    vi.advanceTimersByTime(SESSION_BREAK_MS);
    expect(minutesLeft('b', 10)).toBe(10);
  });
});
