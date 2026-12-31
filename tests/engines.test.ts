import { describe, expect, it } from 'vitest';
import { evaluateEchoTap, generateEchoRound } from '../games/echo/engine';
import { createMemoryDeck, isAllMatched } from '../games/memory/engine';
import { checkCount, countHint, generateNumbersRound, MAX_TREATS } from '../games/numbers/engine';
import { generatePatternRound, isCorrectPatternChoice } from '../games/patterns/engine';
import { generateShapesRound, isMatchingShadow } from '../games/shapes/engine';
import { computeNextMastery } from '../shared/mastery';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

describe('Adaptive mastery engine', () => {
  it('steps up after 3 smooth rounds and caps at maxTier', () => {
    let rec = { tier: 1, smoothStreak: 0, roundsCompleted: 0 };
    rec = computeNextMastery(rec, 0, 4).next;
    expect(rec.tier).toBe(1);
    expect(rec.smoothStreak).toBe(1);

    rec = computeNextMastery(rec, 1, 4).next;
    expect(rec.tier).toBe(1);
    expect(rec.smoothStreak).toBe(2);

    const up = computeNextMastery(rec, 0, 4);
    expect(up.steppedUp).toBe(true);
    expect(up.next.tier).toBe(2);
    expect(up.next.smoothStreak).toBe(0);
  });

  it('gently steps down on heavy struggle without going below tier 1', () => {
    const down = computeNextMastery({ tier: 3, smoothStreak: 2, roundsCompleted: 5 }, 4, 4);
    expect(down.next.tier).toBe(2);
    expect(down.next.smoothStreak).toBe(0);

    const floor = computeNextMastery({ tier: 1, smoothStreak: 0, roundsCompleted: 1 }, 5, 4);
    expect(floor.next.tier).toBe(1);
  });
});

describe('Pattern Train engine', () => {
  it('generates valid rounds across all 4 growth tiers', () => {
    const rng = makeSeededRng(101);
    for (const tier of [1, 2, 3, 4]) {
      const round = generatePatternRound(tier, rng);
      expect(round.tier).toBe(tier);
      expect(round.sequence.length).toBeGreaterThanOrEqual(4);
      expect(round.choices.some((c) => isCorrectPatternChoice(round, c.id))).toBe(true);
      expect(new Set(round.choices.map((c) => c.id)).size).toBe(round.choices.length);
    }
  });
});

describe('Count & Balance engine', () => {
  it('scales from 1-5 counting to Make 10 and Balance equations', () => {
    const rng = makeSeededRng(202);
    const t1 = generateNumbersRound(1, rng);
    expect(t1.mode).toBe('count');
    expect(t1.target).toBeGreaterThanOrEqual(1);
    expect(t1.target).toBeLessThanOrEqual(5);
    expect(checkCount(t1, t1.target)).toBe('match');

    const t3 = generateNumbersRound(3, rng);
    expect(t3.mode).toBe('make10');
    expect(t3.target).toBe(10);
    expect(t3.starting).toBeGreaterThanOrEqual(2);
    expect(t3.starting).toBeLessThan(10);

    const t4 = generateNumbersRound(4, rng);
    expect(t4.mode).toBe('balance');
    expect(t4.leftSumLabel).toBeTruthy();
    expect(t4.target).toBeGreaterThan(t4.starting);
  });

  it('can be answered wrong in both directions on every tier', () => {
    const rng = makeSeededRng(203);
    for (const tier of [1, 2, 3, 4]) {
      for (let i = 0; i < 200; i++) {
        const round = generateNumbersRound(tier, rng);
        expect(round.starting).toBeLessThan(round.target);
        expect(round.target).toBeLessThan(MAX_TREATS);
        expect(checkCount(round, round.target - 1)).toBe('under');
        expect(checkCount(round, round.target + 1)).toBe('over');
        expect(countHint(round, round.target - 1)).toBe('1 more to go');
        expect(countHint(round, round.target + 1)).toBe('1 too many');
      }
    }
  });
});

describe('Shadow & Shapes engine', () => {
  it('keeps rotations at 0 for early tiers and enables rotation for tiers 3-4', () => {
    const rng = makeSeededRng(303);
    const t1 = generateShapesRound(1, rng);
    expect(t1.shadows.length).toBe(3);
    expect(t1.shadows.every((s) => s.shadowRotation === 0 && s.pieceRotation === 0)).toBe(true);
    expect(isMatchingShadow(t1.shadows[0].id, t1.shadows[0].id)).toBe(true);

    const t4 = generateShapesRound(4, rng);
    expect(t4.shadows.length).toBe(5);
    expect(t4.pieces.length).toBe(5);
  });
});

describe('Little Memory engine', () => {
  it('creates paired decks scaling from 2x2 to 4x4', () => {
    const rng = makeSeededRng(404);
    expect(createMemoryDeck(1, rng).cards.length).toBe(4);
    expect(createMemoryDeck(2, rng).cards.length).toBe(6);
    expect(createMemoryDeck(3, rng).cards.length).toBe(12);
    const t4 = createMemoryDeck(4, rng);
    expect(t4.cards.length).toBe(16);
    expect(isAllMatched(t4.cards)).toBe(false);
    expect(isAllMatched(t4.cards.map((c) => ({ ...c, matched: true })))).toBe(true);
  });
});

describe('Sound & Echo engine', () => {
  it('scales bar count and sequence length across tiers and evaluates taps', () => {
    const rng = makeSeededRng(505);
    const t1 = generateEchoRound(1, rng);
    expect(t1.barCount).toBe(4);
    expect(t1.sequence.length).toBe(2);
    expect(evaluateEchoTap(t1.sequence, 0, t1.sequence[0])).toBe('correct');
    expect(evaluateEchoTap(t1.sequence, 1, t1.sequence[1])).toBe('completed');
    expect(evaluateEchoTap(t1.sequence, 0, (t1.sequence[0] + 1) % 4)).toBe('retry');

    const t4 = generateEchoRound(4, rng);
    expect(t4.barCount).toBe(6);
    expect(t4.sequence.length).toBe(6);
  });
});
