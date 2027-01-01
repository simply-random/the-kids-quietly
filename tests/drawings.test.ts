import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DRAWINGS_KEY, forgetDrawings, keepDrawing, loadDrawings, MAX_DRAWINGS, MAX_SAVED_LENGTH, slim, throwAway, type Mark } from '../shared/drawings';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  });
});

const line = (n = 3): Mark => ({ color: '#d64545', width: 0.04, points: Array.from({ length: n }, (_, i) => [(i % 90) / 90, i / 1000] as const) });

describe('Kept drawings', () => {
  it('keeps a few for each child, newest first, until one is thrown away', () => {
    for (let i = 1; i <= MAX_DRAWINGS; i++) expect(keepDrawing('a', [line()], i, ['a', 'b'])).toBe(true);
    expect(keepDrawing('a', [line()], 9, ['a', 'b'])).toBe(false);
    expect(keepDrawing('b', [line()], 1, ['a', 'b'])).toBe(true);
    expect(loadDrawings('a').map((d) => d.tall)).toEqual([6, 5, 4, 3, 2, 1]);
    throwAway('a', loadDrawings('a')[2].id);
    expect(keepDrawing('a', [line()], 7, ['a', 'b'])).toBe(true);
    expect(loadDrawings('a').map((d) => d.tall)).toEqual([7, 6, 5, 3, 2, 1]);
    expect(new Set(loadDrawings('a').map((d) => d.id)).size).toBe(6);
  });

  it('goes with the child, and leaves nothing from one who is gone', () => {
    keepDrawing('a', [line()], 1, ['a', 'b']);
    keepDrawing('b', [line()], 1, ['a', 'b']);
    forgetDrawings('a');
    expect(loadDrawings('a')).toEqual([]);
    keepDrawing('c', [line()], 1, ['c']);
    expect(loadDrawings('b')).toEqual([]);
  });

  it('leaves room for levels and stickers, and keeps what was there', () => {
    keepDrawing('a', [line()], 1, ['a']);
    expect(keepDrawing('a', [line(MAX_SAVED_LENGTH / 8)], 1, ['a'])).toBe(false);
    expect(loadDrawings('a')).toHaveLength(1);
  });

  it('ignores damaged drawings', () => {
    data.set(DRAWINGS_KEY, JSON.stringify({ a: [null, { id: '1' }, { id: '2', tall: 1, marks: [{ color: 'x', width: 1, points: [[1]] }] }, { id: '3', tall: 1, marks: [] }], b: 5 }));
    expect(loadDrawings('a').map((d) => d.id)).toEqual(['3']);
    expect(loadDrawings('b')).toEqual([]);
    data.set(DRAWINGS_KEY, '{oops');
    expect(loadDrawings('a')).toEqual([]);
  });

  it('thins out a line but keeps its ends', () => {
    const slow: Mark = { ...line(), points: Array.from({ length: 1000 }, (_, i) => [i / 10000, 0.123456] as const) };
    const thin = slim(slow);
    expect(thin.points.length).toBeLessThan(40);
    expect(thin.points[0]).toEqual([0, 0.123]);
    expect(thin.points.at(-1)![0]).toBeCloseTo(0.1, 2);
  });
});
