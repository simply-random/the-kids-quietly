import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD_GROUPS } from '../games/board/groups';
import { FREE_DRAWING, GAME_CATALOG, TALK_BOARD, TOPICS } from '../shared/stages';
import { NOT_ON_BOARD, TALK_WORDS, type TalkWordId } from '../shared/TalkPictures';

describe('Talking Board', () => {
  it('has a place for every word, and none twice on a page', () => {
    const placed = new Set<string>(BOARD_GROUPS.flatMap((g) => g.words));
    expect(Object.keys(TALK_WORDS).filter((id) => !placed.has(id) && !NOT_ON_BOARD.includes(id as TalkWordId))).toEqual([]);
    for (const g of BOARD_GROUPS) expect(new Set(g.words).size, g.id).toBe(g.words.length);
  });

  it('is built and saved for offline use along with every game', () => {
    const build = readFileSync('scripts/build_hub_all.mjs', 'utf8');
    for (const id of [TALK_BOARD.id, FREE_DRAWING.id, ...GAME_CATALOG.map((g) => g.id)]) expect(build).toContain(`{ id: '${id}'`);
  });
});

describe('Home page cards', () => {
  it('keep each topic together, in the same order as the headings', () => {
    const order = GAME_CATALOG.map((g) => TOPICS.findIndex((topic) => topic.id === g.topic));
    expect(order).not.toContain(-1);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(new Set(order).size).toBe(TOPICS.length);
  });

  it('say what each game is about in a few words', () => {
    for (const g of GAME_CATALOG) {
      expect(g.intro.length, g.id).toBeGreaterThan(10);
      expect(g.intro.length, g.id).toBeLessThanOrEqual(42);
    }
  });
});
