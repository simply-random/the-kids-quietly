import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateChineseRound } from '../games/chinese/engine';
import { generateClockRound } from '../games/clock/engine';
import { generateDrawRound } from '../games/draw/engine';
import { generateLettersRound } from '../games/letters/engine';
import { generateMeasureRound } from '../games/measure/engine';
import { generateNumbersRound } from '../games/numbers/engine';
import { generateShopRound } from '../games/shop/engine';
import { generateSortingRound } from '../games/sorting/engine';
import { generateStoryRound } from '../games/story/engine';
import { generateTalkRound } from '../games/talk/engine';
import { generatePatternRound } from '../games/patterns/engine';
import { createBackup, parseBackup } from '../shared/backup';
import { loadStore, nextReview, recordRoundCompletion, resetTiersForStage, setManualTier } from '../shared/mastery';
import { saveProfileStore, loadProfileStore } from '../shared/profiles';
import { getGameMeta } from '../shared/stages';
import { MAX_REVIEW_ITEMS, REVIEW_KEY_PATTERN, reviewLabels } from '../shared/review';

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  });
  vi.stubGlobal('window', new EventTarget());
  setManualTier('kid', 'letters', 1);
});

const play = (key: string, stumbled = false, tier = 1) =>
  recordRoundCompletion('kid', 'emerging', 'letters', stumbled ? 2 : 0, { tier, key, stumbled });
const saved = () => loadStore().kid!.letters!;

/** Plays `count` rounds, taking whatever is due; returns the rounds on which something came back. */
function playOn(count: number, stumbleOn: (key: string, n: number) => boolean = () => false) {
  const back: number[] = [];
  for (let n = 1; n <= count; n++) {
    const due = nextReview('kid', 'letters', 1);
    if (due) back.push(n);
    const key = due?.key ?? 'fresh';
    play(key, stumbleOn(key, n));
    setManualTier('kid', 'letters', 1);
  }
  return back;
}

describe('Bringing missed items back', () => {
  it('returns after 2, 5 and 12 rounds, then is learned', () => {
    play('B', true);
    expect(playOn(60)).toEqual([3, 9, 22]);
    expect(saved().review).toEqual([]);
  });

  it('starts the wait again after another stumble', () => {
    play('B', true);
    expect(playOn(12, (key, n) => key === 'B' && n === 3)).toEqual([3, 6, 12]);
  });

  it('always puts a fresh round between two that come back', () => {
    for (const key of 'ABCDEFGH') play(key, true);
    const back = playOn(20);
    expect(back.length).toBeGreaterThan(5);
    back.slice(1).forEach((n, i) => expect(n - back[i]).toBeGreaterThan(1));
  });

  it('does not repeat what was just on screen, or count a lucky early answer', () => {
    play('B', true);
    play('B');
    expect(saved().review?.[0].step).toBe(0);
    play('C');
    expect(nextReview('kid', 'letters', 1, 'B')).toBeUndefined();
    expect(nextReview('kid', 'letters', 1)?.key).toBe('B');
  });

  it('still asks after one level up, without moving the level, and forgets after two', () => {
    play('B', true);
    setManualTier('kid', 'letters', 2);
    play('c', false, 2);
    play('d', false, 2);
    expect(nextReview('kid', 'letters', 2)).toMatchObject({ key: 'B', tier: 1 });
    recordRoundCompletion('kid', 'emerging', 'letters', 5, { tier: 1, key: 'B', stumbled: true });
    expect(saved()).toMatchObject({ tier: 2, smoothStreak: 2, roundsCompleted: 4 });
    setManualTier('kid', 'letters', 3);
    play('cup', false, 3);
    expect(saved().review).toEqual([]);
  });

  it('keeps the list short and clears it when the growth stage changes', () => {
    for (let i = 0; i < 30; i++) play(`k${i}`, true);
    expect(saved().review).toHaveLength(MAX_REVIEW_ITEMS);
    resetTiersForStage('kid', 'sharp');
    expect(saved().review).toBeUndefined();
  });

  it('works with progress saved before this existed', () => {
    recordRoundCompletion('kid', 'early', 'letters', 0);
    expect(nextReview('kid', 'letters', 1)).toBeUndefined();
    play('B', true);
    expect(saved().review).toHaveLength(1);
  });

  it('survives a backup and drops damaged entries', () => {
    saveProfileStore(loadProfileStore());
    recordRoundCompletion('child-1', 'early', 'clock', 2, { tier: 3, key: ':45', stumbled: true });
    const backup = createBackup();
    const record = backup.mastery['child-1']!.clock!;
    const before = structuredClone(record.review);
    (record.review as unknown[]).push(null, { key: '<b>' }, { key: 5 });
    expect(parseBackup(JSON.stringify(backup))?.mastery['child-1']?.clock?.review).toEqual(before);
  });
});

describe('Asking for something again', () => {
  const make = {
    letters: (tier: number, want?: string) => generateLettersRound(tier, undefined, Math.random, want),
    chinese: (tier: number, want?: string) => generateChineseRound(tier, undefined, Math.random, want),
    clock: (tier: number, want?: string) => generateClockRound(tier, undefined, Math.random, want),
    numbers: (tier: number, want?: string) => generateNumbersRound(tier, Math.random, want),
    measure: (tier: number, want?: string) => generateMeasureRound(tier, undefined, Math.random, want),
    shop: (tier: number, want?: string) => generateShopRound(tier, undefined, Math.random, want),
    draw: (tier: number, want?: string) => generateDrawRound(tier, undefined, Math.random, want),
    sorting: (tier: number, want?: string) => generateSortingRound(tier, Math.random, want),
    story: (tier: number, want?: string) => generateStoryRound(tier, undefined, Math.random, want),
    talk: (tier: number, want?: string) => generateTalkRound(tier, undefined, Math.random, want),
    patterns: (tier: number, want?: string) => generatePatternRound(tier, Math.random, want),
  };

  it('every game can bring back anything it asked, with a readable name', () => {
    for (const [id, generate] of Object.entries(make)) {
      for (let tier = 1; tier <= getGameMeta(id as keyof typeof make).maxTier; tier++) {
        const keys = new Set(Array.from({ length: 300 }, () => generate(tier).key));
        for (const key of keys) {
          if (!key) {
            expect([id, tier]).toEqual(['patterns', 1]);
            continue;
          }
          expect(key).toMatch(REVIEW_KEY_PATTERN);
          for (let i = 0; i < 5; i++) expect(generate(tier, key)).toMatchObject({ tier, key });
          const [label] = reviewLabels(id as keyof typeof make, [{ tier, key, step: 0, last: 0 }]);
          expect(label).not.toMatch(/undefined|NaN/);
        }
      }
    }
  });

  it('falls back to a fresh round for a key it does not know', () => {
    for (const generate of Object.values(make)) expect(generate(3, 'zzz').tier).toBe(3);
  });
});
