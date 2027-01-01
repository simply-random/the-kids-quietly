import { describe, expect, it } from 'vitest';
import { follow, generateDrawRound, heading, isAstray, isDone, missesFrom, NOT_YET, REACH } from '../games/draw/engine';
import { CHARACTERS, distance, LETTERS, PICTURES, ROADS, SHAPES, type Pt, type Stroke } from '../games/draw/paths';
import type { Mark } from '../shared/drawings';
import { visible, type Step } from '../games/paint/sheet';

const ALL: [name: string, tier: number, strokes: readonly Stroke[]][] = [
  ...Object.entries(ROADS).map(([k, s]): [string, number, readonly Stroke[]] => [k, 1, [s]]),
  ...Object.entries(SHAPES).map(([k, s]): [string, number, readonly Stroke[]] => [k, 2, s]),
  ...Object.entries(PICTURES).map(([k, parts]): [string, number, readonly Stroke[]] => [k, 3, parts.filter((p) => p.missing).map((p) => p.line)]),
  ...Object.entries(LETTERS).map(([k, s]): [string, number, readonly Stroke[]] => [k, 4, s]),
  ...CHARACTERS.map((c): [string, number, readonly Stroke[]] => [c.word, 5, c.strokes]),
];

/** Draws through the points, as a finger reported now and then would. */
function draw(stroke: Stroke, finger: readonly Pt[], reach: number, at = NOT_YET): number {
  let now = at;
  let last = finger[0];
  for (const p of finger) {
    now = follow(stroke, now, last, p, reach);
    last = p;
  }
  return now;
}

describe('Trace & Draw paths', () => {
  it('stay inside the board, in small steps', () => {
    for (const [name, , strokes] of ALL) {
      expect(strokes.length, name).toBeGreaterThan(0);
      for (const s of strokes) {
        for (const [x, y] of s) expect(x >= 15 && x <= 285 && y >= 15 && y <= 292, `${name} ${x},${y}`).toBe(true);
        for (let i = 1; i < s.length; i++) expect(distance(s[i], s[i - 1]), name).toBeLessThan(9);
      }
    }
  });

  it('has every letter, every digit, and characters listed once', () => {
    const wanted = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'];
    expect(Object.keys(LETTERS).sort()).toEqual(wanted.sort());
    expect(new Set(CHARACTERS.map((c) => c.word)).size).toBe(CHARACTERS.length);
    const strokes = { 一: 1, 二: 2, 三: 3, 十: 2, 人: 2, 大: 3, 小: 3, 口: 3, 日: 4, 月: 4, 目: 5, 田: 5, 山: 3, 木: 4, 水: 4, 火: 4, 土: 3, 上: 3, 下: 3, 中: 4 };
    expect(Object.fromEntries(CHARACTERS.map((c) => [c.word, c.strokes.length]))).toEqual(strokes);
  });
});

describe('Following a finger', () => {
  it('finishes every line when it is traced, neatly or with a wobble', () => {
    for (const [name, tier, strokes] of ALL) {
      const reach = REACH[tier - 1];
      for (const s of strokes) {
        expect(isDone(s, draw(s, s, reach)), name).toBe(true);
        const wobbly = s.map(([x, y], i): Pt => [x + 10 * Math.sin(i / 3), y + 10 * Math.cos(i / 4)]);
        expect(isDone(s, draw(s, wobbly, reach)), `${name}, wobbly`).toBe(true);
        // A slow screen reports only a few places.
        const rare = s.filter((_, i) => i % 4 === 0 || i === s.length - 1);
        expect(isDone(s, draw(s, rare, reach)), `${name}, slow screen`).toBe(true);
      }
    }
  });

  it('can be done by tapping along the line, for children who cannot drag', () => {
    for (const [name, tier, strokes] of ALL) {
      for (const s of strokes) {
        let now = NOT_YET;
        for (const p of s.filter((_, i) => i % 2 === 0 || i === s.length - 1)) now = follow(s, now, p, p, REACH[tier - 1]);
        expect(isDone(s, now), name).toBe(true);
      }
    }
  });

  it('goes on after a finger is lifted, from where it stopped', () => {
    const s = SHAPES.circle[0];
    const half = draw(s, s.slice(0, 40), 34);
    expect(half).toBeGreaterThan(35);
    expect(isDone(s, half)).toBe(false);
    expect(draw(s, [[290, 290]], 34, half)).toBe(half);
    expect(isDone(s, draw(s, s.slice(half), 34, half))).toBe(true);
  });

  it('does not start at the wrong end, or skip ahead', () => {
    const s = LETTERS.C[0];
    expect(draw(s, [...s].reverse().slice(0, 20), 27)).toBe(NOT_YET);
    const circle = SHAPES.circle[0];
    // Straight across from the top to the bottom is no circle.
    expect(isDone(circle, draw(circle, [[150, 55], [150, 245], [150, 55]], 34))).toBe(false);
    expect(draw(circle, [circle[0]], 34)).toBeLessThan(6);
  });

  it('notices a finger far from the line, but not a wobble', () => {
    const s = ROADS.straight;
    expect(isAstray(s, 10, [s[10][0], 175], 40)).toBe(false);
    expect(isAstray(s, 10, [s[10][0], 250], 40)).toBe(true);
    expect([0, 1, 2, 3, 8].map(missesFrom)).toEqual([0, 0, 1, 1, 4]);
  });

  it('points the arrow along the line', () => {
    expect(heading(ROADS.straight, NOT_YET)).toBe(0);
    expect(heading(SHAPES.down[0], 5)).toBe(90);
    expect(heading(LETTERS.i[1], NOT_YET)).toBe(0);
  });
});

describe('Trace & Draw rounds', () => {
  it('never ask for the same thing twice running', () => {
    for (let tier = 1; tier <= 5; tier++) {
      let last: string | undefined;
      for (let n = 0; n < 300; n++) {
        const round = generateDrawRound(tier, last);
        expect(round.key).not.toBe(last);
        expect(round.strokes.length).toBeGreaterThan(0);
        last = round.key;
      }
    }
  });
});

describe('Free drawing', () => {
  const mark = (color: string): Mark => ({ color, width: 0.04, points: [[0, 0]] });

  it('brings back a picture that was wiped by accident', () => {
    const steps: Step[] = [mark('a'), mark('b'), [], mark('c')];
    expect(visible(steps).map((m) => m.color)).toEqual(['c']);
    expect(visible(steps.slice(0, 3))).toEqual([]);
    expect(visible(steps.slice(0, 2)).map((m) => m.color)).toEqual(['a', 'b']);
  });
});
