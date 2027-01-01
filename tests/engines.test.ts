import { describe, expect, it } from 'vitest';
import { evaluateEchoTap, generateEchoRound } from '../games/echo/engine';
import { createMemoryDeck, isAllMatched, isForgottenPair, memoryMisses } from '../games/memory/engine';
import { checkCount, countHint, generateNumbersRound, MAX_TREATS } from '../games/numbers/engine';
import { generatePatternRound, isCorrectPatternChoice } from '../games/patterns/engine';
import { CHIRAL_BLOCKS, generateShapesRound, isMatchingShadow, isSameTurn, orientCells } from '../games/shapes/engine';
import {
  areConfusable,
  CLUE_WORDS,
  generateLettersRound,
  isNextLetter,
  lettersNeeded,
  PICTURE_WORDS,
} from '../games/letters/engine';
import { addMinutes, generateClockRound, handAngles, isSameTime, sayTime, swappedHands, timeKey } from '../games/clock/engine';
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

    const t3 = generateNumbersRound(4, rng);
    expect(t3.mode).toBe('make10');
    expect(t3.target).toBe(10);
    expect(t3.starting).toBeGreaterThanOrEqual(2);
    expect(t3.starting).toBeLessThan(10);

    const t4 = generateNumbersRound(6, rng);
    expect(t4.mode).toBe('balance');
    expect(t4.leftSumLabel).toBeTruthy();
    expect(t4.target).toBeGreaterThan(t4.starting);
  });

  it('can be answered wrong in both directions on every bowl tier', () => {
    const rng = makeSeededRng(203);
    for (const tier of [1, 2, 4, 6]) {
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
  it('never needs turning on the first three tiers', () => {
    const rng = makeSeededRng(303);
    const t1 = generateShapesRound(1, rng);
    expect(t1.shadows.length).toBe(3);
    expect(t1.shadows.every((s) => s.shadowRotation === 0 && s.pieceRotation === 0)).toBe(true);
    expect(isMatchingShadow(t1.shadows[0].id, t1.shadows[0].id)).toBe(true);
    for (const [tier, count] of [[2, 4], [3, 6]]) {
      const { pieces } = generateShapesRound(tier, rng);
      expect(pieces).toHaveLength(count);
      expect(pieces.every((p) => p.pieceRotation === 0)).toBe(true);
    }
  });

  it('always starts tier 4 pieces turned the wrong way', () => {
    const rng = makeSeededRng(304);
    for (let i = 0; i < 200; i++) {
      const round = generateShapesRound(4, rng);
      expect(round.mode).toBe('turn');
      expect(round.pieces.length).toBe(4);
      for (const p of round.pieces) {
        expect(p.id).not.toBe('hexagon');
        expect(isSameTurn(p.pieceRotation, p.shadowRotation)).toBe(false);
      }
    }
    expect(isSameTurn(450, 90)).toBe(true);
  });

  it('uses only blocks that can never be turned into their mirror image', () => {
    for (const block of CHIRAL_BLOCKS) {
      const turned = [0, 1, 2, 3].map((t) => JSON.stringify(orientCells(block, t)));
      const mirrored = [0, 1, 2, 3].map((t) => JSON.stringify(orientCells(block, t, true)));
      expect(new Set([...turned, ...mirrored]).size).toBe(8);
    }
  });

  it('gives each tier 5 puzzle exactly one choice that is only turned', () => {
    const rng = makeSeededRng(305);
    for (let i = 0; i < 200; i++) {
      const round = generateShapesRound(5, rng);
      expect(round.puzzles.length).toBe(3);
      for (const puzzle of round.puzzles) {
        const turned = [1, 2, 3].map((t) => JSON.stringify(orientCells(puzzle.target, t)));
        const looks = puzzle.choices.map((c) => JSON.stringify(c.cells));
        expect(new Set([...looks, JSON.stringify(puzzle.target)]).size).toBe(5);
        for (const c of puzzle.choices) expect(turned.includes(JSON.stringify(c.cells))).toBe(c.correct);
        expect(puzzle.choices.filter((c) => c.correct).length).toBe(1);
      }
    }
  });
});

describe('Little Memory engine', () => {
  it('creates paired decks scaling from 2x2 to 4x4', () => {
    const rng = makeSeededRng(404);
    expect(createMemoryDeck(1, rng).cards.length).toBe(4);
    expect(createMemoryDeck(2, rng).cards.length).toBe(6);
    expect(createMemoryDeck(3, rng).cards.length).toBe(8);
    expect(createMemoryDeck(4, rng).cards.length).toBe(12);
    const t5 = createMemoryDeck(5, rng);
    expect(t5.cards.length).toBe(16);
    expect(isAllMatched(t5.cards)).toBe(false);
    expect(isAllMatched(t5.cards.map((c) => ({ ...c, matched: true })))).toBe(true);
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

describe('Letters & Words engine', () => {
  it('can always be solved, with one right choice for single letters', () => {
    const rng = makeSeededRng(606);
    let last: string | undefined;
    for (const tier of [1, 2, 3, 6, 8]) {
      for (let i = 0; i < 300; i++) {
        const round = generateLettersRound(tier, last, rng);
        expect(round.answer).not.toBe(last);
        last = round.answer;

        const left = [...round.tiles];
        for (let n = 0; n < lettersNeeded(round); n++) {
          const at = left.findIndex((l) => isNextLetter(round, n, l));
          expect(at).toBeGreaterThanOrEqual(0);
          left.splice(at, 1);
        }
        expect(left.length).toBe(tier === 8 ? 3 : 2);
        expect(left.some((l) => round.answer.includes(l) && round.mode !== 'first')).toBe(false);

        if (tier <= 3) {
          const right = round.answer[0];
          expect(round.tiles.filter((l) => l === right).length).toBe(1);
          for (const l of left) expect(areConfusable(l, right, tier === 1 ? 'look' : tier === 2 ? 'small' : 'sound')).toBe(false);
        }
      }
    }
  });

  it('keeps clues from giving the word away and lists each word once', () => {
    for (const { word, clue } of CLUE_WORDS) expect(clue.toLowerCase()).not.toContain(word);
    for (const list of [CLUE_WORDS, PICTURE_WORDS]) {
      const words = list.map((w) => w.word);
      expect(new Set(words).size).toBe(words.length);
      expect(words.every((w) => /^[a-z]{3,9}$/.test(w))).toBe(true);
    }
  });
});

describe('Tick Tock engine', () => {
  it('always offers the answer once among different times', () => {
    const rng = makeSeededRng(707);
    let last: { hour: number; minute: number } | undefined;
    for (const tier of [1, 2, 3, 4, 5, 6, 7]) {
      for (let i = 0; i < 500; i++) {
        const round = generateClockRound(tier, last, rng);
        if (last) expect(isSameTime(round.shown, last)).toBe(false);
        last = round.shown;
        expect(round.choices.length).toBe(tier <= 3 ? 3 : 4);
        expect(new Set(round.choices.map(timeKey)).size).toBe(round.choices.length);
        expect(round.choices.filter((c) => isSameTime(c, round.answer)).length).toBe(1);
        for (const c of round.choices) {
          expect(c.hour).toBeGreaterThanOrEqual(1);
          expect(c.hour).toBeLessThanOrEqual(12);
          // Level 5 also offers 4:07 for 4:35: the number the long hand points to.
          if (tier !== 6) expect(tier === 5 && c.minute === round.shown.minute / 5 ? 0 : c.minute % 5).toBe(0);
        }
        expect(round.answer).toEqual(addMinutes(round.shown, round.minutesLater));
      }
    }
  });

  it('handles the 12 o\'clock wrap, hands and spoken times', () => {
    expect(addMinutes({ hour: 12, minute: 50 }, 20)).toEqual({ hour: 1, minute: 10 });
    expect(addMinutes({ hour: 11, minute: 45 }, 15)).toEqual({ hour: 12, minute: 0 });
    expect(addMinutes({ hour: 1, minute: 0 }, -60)).toEqual({ hour: 12, minute: 0 });
    expect(handAngles({ hour: 12, minute: 30 })).toEqual({ hour: 15, minute: 180 });
    expect(swappedHands({ hour: 3, minute: 30 })).toEqual({ hour: 6, minute: 15 });
    expect(sayTime({ hour: 12, minute: 45 })).toBe('quarter to 1');
    expect(sayTime({ hour: 4, minute: 5 })).toBe('4 oh 5');
  });
});

describe('Fair rounds', () => {
  it('never offers the right pattern answer twice', () => {
    const rng = makeSeededRng(808);
    for (const tier of [1, 2, 3, 4, 5]) {
      for (let i = 0; i < 2000; i++) {
        const ids = generatePatternRound(tier, rng).choices.map((c) => c.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it('leaves a missing car that only one choice can fill', () => {
    const rng = makeSeededRng(810);
    const repeats = { AB: [0, 1], AABB: [0, 0, 1, 1], ABC: [0, 1, 2] };
    const fitsSome = (ids: string[]) =>
      Object.values(repeats).some((unit) => {
        const seen = new Map<number, string>();
        const ok = ids.every((id, i) => {
          const slot = unit[i % unit.length];
          if (!seen.has(slot)) seen.set(slot, id);
          return seen.get(slot) === id;
        });
        return ok && new Set(seen.values()).size === seen.size;
      });
    for (let i = 0; i < 2000; i++) {
      const round = generatePatternRound(3, rng);
      expect(round.sequence).toHaveLength(5);
      const shown = round.sequence.map((c) => c.id);
      const train = (id: string) => [...shown.slice(0, round.gap), id, ...shown.slice(round.gap)];
      expect(round.choices.filter((c) => fitsSome(train(c.id))).map((c) => c.id)).toEqual([round.answer.id]);
    }
  });

  it('only counts forgotten cards as memory misses', () => {
    const { cards } = createMemoryDeck(4, makeSeededRng(909));
    const a = cards[0];
    const mate = cards.find((c) => c.pairId === a.pairId && c.uid !== a.uid)!;
    const other = cards.find((c) => c.pairId !== a.pairId)!;
    expect(isForgottenPair(cards, new Set(), a, other)).toBe(false);
    expect(isForgottenPair(cards, new Set([a.uid]), a, other)).toBe(false);
    expect(isForgottenPair(cards, new Set([mate.uid]), a, other)).toBe(true);
    expect(isForgottenPair(cards, new Set([other.uid]), a, other)).toBe(true);
    expect([memoryMisses(2, 2), memoryMisses(1, 8), memoryMisses(4, 8), memoryMisses(12, 8)]).toEqual([2, 0, 1, 4]);
  });
});
