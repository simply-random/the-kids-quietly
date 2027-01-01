import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getInitialTier, loadStore, nextReview, recordRoundCompletion, setManualTier } from '../shared/mastery';
import { practiceHash, practiceTier } from '../shared/practice';
import { GAME_CATALOG } from '../shared/stages';

const location = { hash: '' };

describe('Playing a level from the All levels page', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    location.hash = '';
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    vi.stubGlobal('location', location);
    vi.stubGlobal('history', { replaceState: (_s: unknown, _t: string, url: string) => void (location.hash = url) });
    return () => vi.unstubAllGlobals();
  });

  it('opens every level of every game, whatever the age', () => {
    for (const game of GAME_CATALOG) {
      for (let tier = 1; tier <= game.maxTier; tier++) {
        location.hash = practiceHash(tier);
        expect(getInitialTier('kid', 'early', game.id)).toBe(tier);
      }
    }
  });

  it('ignores levels that do not exist', () => {
    for (const hash of ['', '#levels', '#level=0', '#level=8', '#level=99', '#level=x', '#level=2x']) {
      location.hash = hash;
      expect(practiceTier('clock'), hash).toBeNull();
      expect(getInitialTier('kid', 'early', 'clock'), hash).toBe(2);
    }
  });

  it('leaves the level, history and missed items alone, however it goes', () => {
    setManualTier('kid', 'letters', 3);
    for (let i = 0; i < 3; i++) {
      recordRoundCompletion('kid', 'early', 'letters', 2, { tier: 3, key: 'B', stumbled: i === 0 });
    }
    const before = JSON.stringify(loadStore());
    expect(nextReview('kid', 'letters', 3)?.key).toBe('B');

    location.hash = practiceHash(4);
    for (const misses of [0, 0, 0, 0, 6, 6, 6]) {
      const { next, steppedUp } = recordRoundCompletion('kid', 'early', 'letters', misses, {
        tier: 4, key: 'cat', stumbled: misses > 0, pickOne: true,
      });
      expect([next.tier, steppedUp]).toEqual([4, false]);
    }
    expect(nextReview('kid', 'letters', 4)).toBeUndefined();
    setManualTier('kid', 'letters', 5);
    expect(getInitialTier('kid', 'early', 'letters')).toBe(5);
    expect(JSON.stringify(loadStore())).toBe(before);

    location.hash = '';
    expect(getInitialTier('kid', 'early', 'letters')).toBe(3);
  });
});
