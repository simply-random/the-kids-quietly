import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackup, parseBackup, restoreBackup } from '../shared/backup';
import { forgetProfile, MASTERY_KEY, recordRoundCompletion, resetTiersForStage, setManualTier } from '../shared/mastery';
import { awardSticker, loadProfileStore, MAX_STICKERS, saveProfileStore } from '../shared/profiles';
import { getProgress, lastPlayedLabel, progressStatus } from '../shared/progress';

let data: Map<string, string>;
let failOn: string | null;

beforeEach(() => {
  data = new Map();
  failOn = null;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (k === failOn) throw new Error('full');
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  });
  vi.stubGlobal('window', new EventTarget());
});
afterEach(() => vi.unstubAllGlobals());

const rounds = (tier: number, ...misses: number[]) => ({
  tier,
  smoothStreak: 0,
  roundsCompleted: misses.length,
  recent: misses.map((m) => ({ tier, misses: m })),
});

describe('Progress summary', () => {
  it('judges recent rounds at the current level only', () => {
    expect(progressStatus(rounds(2, 0, 0))).toBe('few');
    expect(progressStatus(rounds(2, 0, 1, 0))).toBe('smooth');
    expect(progressStatus(rounds(2, 2, 2, 1))).toBe('practicing');
    expect(progressStatus(rounds(2, 5, 3, 4))).toBe('tricky');
    expect(progressStatus(rounds(2, 9, 9, 9, 0, 0, 0, 0, 0))).toBe('smooth');
    expect(progressStatus({ ...rounds(2, 5, 5, 5), tier: 3 })).toBe('few');
    // Saved before round history existed.
    expect(progressStatus({ tier: 1, smoothStreak: 1, roundsCompleted: 40 })).toBe('few');
  });

  it('keeps history through level and stage changes, capped at ten rounds', () => {
    for (let i = 0; i < 14; i++) recordRoundCompletion('kid', 'early', 'numbers', 2);
    setManualTier('kid', 'numbers', 3);
    resetTiersForStage('kid', 'sharp');
    const [entry] = getProgress('kid', 'early');
    expect(entry.record.roundsCompleted).toBe(14);
    expect(entry.record.recent?.length).toBe(10);
    expect(entry.record.lastPlayed).toBeGreaterThan(0);
  });

  it('counts days by the calendar', () => {
    const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
    expect(lastPlayedLabel(at(31, 1), at(31, 23))).toBe('today');
    expect(lastPlayedLabel(at(30, 23), at(31, 1))).toBe('yesterday');
    expect(lastPlayedLabel(at(27, 12), at(31, 12))).toBe('4 days ago');
    expect(lastPlayedLabel(undefined)).toBe('');
  });
});

describe('Stickers and removal', () => {
  it('keeps giving different stickers past 48 and once the jar is full', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < MAX_STICKERS + 8; i++) {
      const s = awardSticker();
      if (i >= MAX_STICKERS) kinds.add(s);
    }
    expect(kinds.size).toBe(8);
    expect(loadProfileStore().profiles[0].stickers).toHaveLength(MAX_STICKERS);
  });

  it('clears only the removed child', () => {
    recordRoundCompletion('a', 'early', 'echo', 0);
    recordRoundCompletion('b', 'early', 'echo', 0);
    forgetProfile('a');
    expect(getProgress('a', 'early')).toEqual([]);
    expect(getProgress('b', 'early')).toHaveLength(1);
  });
});

describe('Backup', () => {
  it('restores a child exactly on an empty device', () => {
    saveProfileStore(loadProfileStore());
    awardSticker();
    recordRoundCompletion('child-1', 'early', 'letters', 1);
    data.set('the-kids-quietly-theme', 'bedtime');
    const before = new Map(data);
    const text = JSON.stringify(createBackup());

    data.clear();
    const backup = parseBackup(text);
    expect(backup && restoreBackup(backup)).toBe(true);
    for (const [key, value] of before) {
      expect(key.endsWith('theme') ? data.get(key) : JSON.parse(data.get(key)!)).toEqual(
        key.endsWith('theme') ? value : JSON.parse(value),
      );
    }
  });

  it('rejects files that are not a backup', () => {
    for (const text of ['', 'nope', '[]', 'null', '{}', '{"app":"the-games-briefly","version":1}']) {
      expect(parseBackup(text)).toBeNull();
    }
    expect(parseBackup(JSON.stringify({ ...createBackup(), profiles: { profiles: [] } }))).toBeNull();
  });

  it('drops damaged parts instead of loading them', () => {
    const backup = parseBackup(
      JSON.stringify({
        app: 'the-kids-quietly',
        version: 1,
        theme: 'neon',
        profiles: {
          activeId: 'gone',
          profiles: [
            { id: 'a', name: 7, stage: 'early', avatar: 'dragon', hiddenGames: ['echo', 'poker', 'paint'], stickers: ['star', 4] },
            { id: 'b', name: 'B', stage: 'constructor' },
            { id: '__proto__', name: 'C', stage: 'early' },
          ],
        },
        mastery: { a: { echo: { tier: 99, smoothStreak: -1, roundsCompleted: 'x', recent: [null, { tier: 2, misses: 1 }] }, poker: {} } },
      }),
    );
    expect(backup?.theme).toBeUndefined();
    expect(backup?.profiles.activeId).toBe('a');
    expect(backup?.profiles.profiles).toHaveLength(1);
    expect(backup?.profiles.profiles[0]).toMatchObject({ name: 'Little Explorer', avatar: 'fox', hiddenGames: ['echo', 'paint'], stickers: ['star'] });
    expect(backup?.mastery.a).toEqual({
      echo: { tier: 4, smoothStreak: 0, roundsCompleted: 0, recent: [{ tier: 2, misses: 1 }] },
    });
  });

  it('puts the old data back if the backup cannot be saved', () => {
    saveProfileStore(loadProfileStore());
    const backup = createBackup();
    backup.profiles.profiles[0].name = 'Someone else';
    const before = new Map(data);
    failOn = MASTERY_KEY;
    expect(restoreBackup(backup)).toBe(false);
    expect(data).toEqual(before);
  });
});
