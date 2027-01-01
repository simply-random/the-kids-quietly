import { describe, expect, it } from 'vitest';
import { addMinutes, generateClockRound, timeKey } from '../games/clock/engine';
import { COINS, countUp, generateMeasureRound, RULER, total, type CoinId } from '../games/measure/engine';

const many = (tier: number) => Array.from({ length: 1500 }, () => generateMeasureRound(tier));
/** In cents for prices like $3.05. */
const value = (s: string) => (s.startsWith('$') ? Math.round(Number(s.slice(1)) * 100) : parseInt(s, 10));

describe('Coins & Rulers', () => {
  it('offers the answer once among different choices', () => {
    for (let tier = 1; tier <= 8; tier++) {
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

  it('adds up bills and coins, and works out change from them', () => {
    const seen = new Set<string>();
    for (const r of [...many(7), ...many(8)]) {
      seen.add(r.key);
      const { scene, prompt } = r;
      for (const c of r.choices) expect(c).toMatch(/^\$\d+\.\d\d$/);
      if (scene.kind === 'cash') {
        expect(value(r.answer)).toBe(scene.bills.reduce((a, b) => a + b * 100, 0) + total(scene.coins));
      } else if (scene.kind === 'written') {
        expect(prompt.match(/\d+/g)!.map(Number)).toEqual([scene.dollars, scene.cents]);
        expect(value(r.answer)).toBe(scene.dollars * 100 + scene.cents);
      } else if (scene.kind === 'pay') {
        expect(value(r.answer)).toBe(scene.paid - scene.price);
        expect(r.key).toBe(`from-${scene.paid / 100}`);
        const steps = countUp(scene.price, scene.paid);
        expect(steps.reduce((sum, s) => sum + s.add, 0)).toBe(value(r.answer));
        expect(steps.at(-1)!.to).toBe(scene.paid);
      } else if (scene.kind === 'prices') {
        expect(value(r.answer)).toBe(scene.prices[0] + scene.prices[1]);
      } else throw new Error(scene.kind);
    }
    expect(seen.size).toBe(7);
  });

  it('never asks the same thing twice running', () => {
    for (let tier = 1; tier <= 8; tier++) {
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

describe('Tick Tock to the minute', () => {
  it('asks only times between the numbers, always beside one a single minute out', () => {
    for (let i = 0; i < 1000; i++) {
      const r = generateClockRound(6);
      expect([r.mode, r.shown.minute % 5 === 0]).toEqual(['read', false]);
      expect(new Set(r.choices.map(timeKey)).size).toBe(4);
      const close = [1, -1].map((m) => timeKey(addMinutes(r.shown, m)));
      expect(r.choices.some((c) => close.includes(timeKey(c)))).toBe(true);
    }
  });
});
