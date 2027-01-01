import { describe, expect, it } from 'vitest';
import { cheapestPair, generateShopRound, GOODS, NEEDS, packId, pairCost, savedByWeek, WANTS, type GoodId } from '../games/shop/engine';
import { isDrawnHere } from '../games/shop/pictures';
import { MONEY_TIPS } from '../shared/moneyTips';
import { STAGE_LIST } from '../shared/stages';
import { readFileSync } from 'node:fs';

const many = (tier: number) => Array.from({ length: 1500 }, () => generateShopRound(tier));
const numbersIn = (s: string) => s.match(/\d+/g)!.map(Number);

describe('Little Shop', () => {
  it('offers the answer once among different choices', () => {
    for (let tier = 1; tier <= 6; tier++) {
      for (const r of many(tier)) {
        expect(r.choices).toHaveLength([3, 3, 4, 4, 3, 4][tier - 1]);
        expect(new Set(r.choices).size).toBe(r.choices.length);
        if (tier !== 3) expect(r.choices).toContain(r.answer);
      }
    }
  });

  it('has exactly one thing that fits, or one that costs too much', () => {
    for (const r of many(1)) {
      if (r.scene.kind !== 'buy') throw new Error('no shop');
      const { have, goods } = r.scene;
      const fits = goods.filter((g) => (r.key === 'enough' ? g.price <= have : g.price > have));
      expect(fits.map((g) => g.id)).toEqual([r.answer]);
      expect(goods.every((g) => g.price > 0)).toBe(true);
    }
  });

  it('keeps needs and wants apart', () => {
    expect(NEEDS.filter((id) => WANTS.includes(id))).toEqual([]);
    for (const r of many(2)) {
      const group = r.key === 'need' ? NEEDS : WANTS;
      expect(r.choices.filter((c) => group.includes(c as GoodId))).toEqual([r.answer]);
    }
  });

  it('leaves a real choice of two things, but not any two', () => {
    for (const r of many(3)) {
      if (r.scene.kind !== 'pickTwo') throw new Error('no shop');
      const { have, goods } = r.scene;
      const ok = goods.flatMap((a, i) => goods.slice(i + 1).map((b) => pairCost(goods, [a.id, b.id]))).filter((sum) => sum <= have);
      expect([2, 3]).toContain(ok.length);
      expect(pairCost(goods, cheapestPair(goods))).toBeLessThanOrEqual(have);
    }
  });

  it('works out saving, prices for each one, and plans', () => {
    for (const r of many(4)) {
      if (r.scene.kind !== 'save') throw new Error('no saving');
      const weeks = savedByWeek(r.scene);
      expect(weeks).toHaveLength(Number(r.answer));
      expect(weeks.at(-1)).toBe(r.scene.cost);
    }
    let lowestIsBest = 0;
    for (const r of many(5)) {
      if (r.scene.kind !== 'packs') throw new Error('no packs');
      const each = (p: { count: number; cents: number }) => p.cents / p.count;
      const [best, next] = [...r.scene.packs].sort((a, b) => each(a) - each(b));
      expect(packId(best)).toBe(r.answer);
      expect(each(next)).toBeGreaterThan(each(best));
      if (best.cents === Math.min(...r.scene.packs.map((p) => p.cents))) lowestIsBest++;
    }
    expect(lowestIsBest).toBeGreaterThan(500);
    expect(lowestIsBest).toBeLessThan(1000);
    for (const r of many(6)) {
      const [a, b, c, d] = numbersIn(r.prompt);
      const left = { jars: a - b - c, half: a / 2 - b, party: a - b - c * d }[r.key];
      expect(r.answer).toBe(`$${left}`);
      expect(left).toBeGreaterThan(0);
    }
  });

  it('never asks the same thing twice running', () => {
    for (let tier = 1; tier <= 6; tier++) {
      let last = generateShopRound(tier);
      for (let i = 0; i < 300; i++) {
        const next = generateShopRound(tier, last);
        expect([next.prompt, next.answer]).not.toEqual([last.prompt, last.answer]);
        last = next;
      }
    }
  });

  it('has a picture for everything', () => {
    const shared = readFileSync('shared/WordPictures.tsx', 'utf8');
    for (const id of Object.keys(GOODS) as GoodId[]) {
      expect(isDrawnHere(id) || new RegExp(`^  ${id}: `, 'm').test(shared), id).toBe(true);
    }
  });
});

describe('Money tips', () => {
  it('has different ones for every age', () => {
    const all = STAGE_LIST.flatMap((s) => MONEY_TIPS[s.id]);
    expect(all).toHaveLength(12);
    expect(new Set(all).size).toBe(12);
  });
});
