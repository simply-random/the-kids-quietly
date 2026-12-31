import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getInitialTier,
  getMasteryRecord,
  recordRoundCompletion,
  resetTiersForStage,
  setManualTier,
} from '../shared/mastery';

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
    expect(getInitialTier('kid', 'independent', 'numbers')).toBe(3);
    expect(getMasteryRecord('kid', 'independent', 'numbers')).toMatchObject({
      tier: 3,
      smoothStreak: 0,
      roundsCompleted: 1,
    });

    resetTiersForStage('kid', 'early');
    expect(getInitialTier('kid', 'early', 'numbers')).toBe(1);
  });

  it('keeps progress made after a parent picks a level', () => {
    setManualTier('kid', 'numbers', 2);
    for (let i = 0; i < 3; i++) recordRoundCompletion('kid', 'early', 'numbers', 0);
    expect(getInitialTier('kid', 'early', 'numbers')).toBe(3);
  });

  it('leaves other children alone', () => {
    recordRoundCompletion('a', 'early', 'numbers', 0);
    recordRoundCompletion('b', 'early', 'numbers', 0);
    resetTiersForStage('a', 'sharp');
    expect(getInitialTier('a', 'sharp', 'numbers')).toBe(4);
    expect(getInitialTier('b', 'early', 'numbers')).toBe(1);
  });
});
