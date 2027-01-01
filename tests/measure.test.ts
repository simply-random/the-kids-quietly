import { describe, expect, it } from 'vitest';
import { generateClockRound, timeKey } from '../games/clock/engine';
import { COINS, generateMeasureRound, RULER, total, type CoinId } from '../games/measure/engine';

const many = (tier: number) => Array.from({ length: 1500 }, () => generateMeasureRound(tier));
const value = (s: string) => parseInt(s, 10);

describe('Coins & Rulers', () => {
  it('offers the answer once among different choices', () => {
    for (let tier = 1; tier <= 6; tier++) {
      for (const r of many(tier)) {
        expect(r.choices).toHaveLength(tier === 1 ? 3 : 4);
        expect(new Set(r.choices).size).toBe(r.choices.length);
        expect(r.choices).toContain(r.answer);
        if (tier !== 3) expect(r.choices.every((c) => value(c) > 0)).toBe(true);
      }
    }
  });

  it('has the right answers', () => {
    for (const r of many(1)) {
      const lengths = r.choices.map(Number);
      expect(Number(r.answer)).toBe(r.prompt.includes('longest') ? Math.max(...lengths) : Math.min(...lengths));
      expect(Math.max(...lengths)).toBeLessThanOrEqual(RULER);
    }
    for (const r of many(3)) {
      const coin = COINS[r.answer as CoinId];
      expect(r.prompt.includes(coin.name) || r.prompt.match(/\d+/)?.[0] === String(coin.cents)).toBe(true);
    }
    for (const r of many(4)) {
      if (r.scene.kind !== 'ruler') throw new Error('no ruler');
      expect(value(r.answer)).toBe(r.scene.length);
      expect(r.scene.start + r.scene.length).toBeLessThanOrEqual(RULER);
      expect(r.scene.start > 0).toBe(r.key === 'offset');
    }
    for (const r of many(5)) {
      if (r.scene.kind !== 'coins') throw new Error('no coins');
      expect(value(r.answer)).toBe(total(r.scene.coins));
      expect(value(r.answer)).toBeLessThan(100);
    }
    for (const r of many(6)) {
      const price = value(r.prompt.match(/\d+/)![0]);
      expect(value(r.answer)).toBe(r.scene.kind === 'coins' ? price - total(r.scene.coins) : 100 - price);
    }
  });

  it('never asks the same thing twice running', () => {
    for (let tier = 1; tier <= 6; tier++) {
      let last = generateMeasureRound(tier);
      for (let i = 0; i < 300; i++) {
        const next = generateMeasureRound(tier, last);
        expect([next.prompt, next.answer]).not.toEqual([last.prompt, last.answer]);
        last = next;
      }
    }
  });
});

describe('Tick Tock to five minutes', () => {
  it('asks only the times the quarter-hour level does not', () => {
    for (let i = 0; i < 1000; i++) {
      const r = generateClockRound(5);
      expect([r.mode, r.shown.minute % 15 === 0, r.shown.minute % 5]).toEqual(['read', false, 0]);
      expect(r.choices).toHaveLength(4);
      expect(new Set(r.choices.map(timeKey)).size).toBe(4);
      expect(r.choices.map(timeKey)).toContain(timeKey(r.shown));
    }
  });
});
