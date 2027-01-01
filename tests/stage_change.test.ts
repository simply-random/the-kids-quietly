import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getInitialTier,
  getMasteryRecord,
  recordRoundCompletion,
  resetTiersForStage,
  setManualTier,
} from '../shared/mastery';
import { GAME_CATALOG } from '../shared/stages';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('Changing the growth stage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    return () => vi.unstubAllGlobals();
  });

  it('moves games already played to the new stage level and keeps round counts', () => {
    recordRoundCompletion('kid', 'early', 'numbers', 0);
    expect(getInitialTier('kid', 'independent', 'numbers')).toBe(1);

    resetTiersForStage('kid', 'independent');
    expect(getInitialTier('kid', 'independent', 'numbers')).toBe(7);
    expect(getMasteryRecord('kid', 'independent', 'numbers')).toMatchObject({
      tier: 7,
      smoothStreak: 0,
      roundsCompleted: 1,
    });

    resetTiersForStage('kid', 'early');
    expect(getInitialTier('kid', 'early', 'numbers')).toBe(1);
  });

  it('keeps progress made after a parent picks a level', () => {
    setManualTier('kid', 'numbers', 2);
    for (let i = 0; i < 2; i++) recordRoundCompletion('kid', 'early', 'numbers', 0);
    expect(getInitialTier('kid', 'early', 'numbers')).toBe(3);
  });

  it('lets ages 3–5 move up after two smooth rounds, but only to their top level', () => {
    for (const game of GAME_CATALOG) {
      const level = () => getInitialTier('kid', 'early', game.id);
      const start = level();
      expect(start).toBeLessThanOrEqual(game.earlyTopTier);
      for (let i = 0; i < 2; i++) recordRoundCompletion('kid', 'early', game.id, 0);
      expect(level()).toBe(Math.min(start + 1, game.earlyTopTier));
      for (let i = 0; i < 30; i++) recordRoundCompletion('kid', 'early', game.id, 0);
      expect(level()).toBe(game.earlyTopTier);
    }
  });

  it('keeps a harder level that a grown-up chose', () => {
    setManualTier('kid', 'clock', 5);
    for (let i = 0; i < 5; i++) recordRoundCompletion('kid', 'early', 'clock', 0);
    expect(getInitialTier('kid', 'early', 'clock')).toBe(5);
    recordRoundCompletion('kid', 'early', 'clock', 5);
    expect(getInitialTier('kid', 'early', 'clock')).toBe(4);
  });

  it('leaves other children alone', () => {
    recordRoundCompletion('a', 'early', 'numbers', 0);
    recordRoundCompletion('b', 'early', 'numbers', 0);
    resetTiersForStage('a', 'sharp');
    expect(getInitialTier('a', 'sharp', 'numbers')).toBe(11);
    expect(getInitialTier('b', 'early', 'numbers')).toBe(1);
  });
});
