import { describe, expect, it } from 'vitest';
import { generateStoryRound, isRightChoice, spokenStep } from '../games/story/engine';
import { STORIES } from '../games/story/stories';
import { FEELINGS, isAlike, SAYINGS } from '../games/talk/engine';
import { KIND_NAMES } from '../shared/review';
import { TALK_WORDS, type TalkWordId } from '../shared/TalkPictures';

const many = (tier: number) => Array.from({ length: 600 }, () => generateStoryRound(tier));

describe('Story Time', () => {
  it('offers three choices with exactly one right, or four pictures to put in order', () => {
    for (let tier = 1; tier <= 5; tier++) {
      for (const round of many(tier)) {
        const ids = round.choices.map((c) => c.id);
        expect(new Set(ids).size).toBe(tier === 4 ? 4 : 3);
        expect(round.answer).toHaveLength(tier === 4 ? 4 : 1);
        expect(ids.filter((id) => isRightChoice(round, 0, id))).toHaveLength(1);
        if (tier === 4) expect(ids).not.toEqual(round.answer);
      }
    }
  });

  it('tells every page once, in order, and ends with the child telling it at the last level', () => {
    for (const tier of [1, 2, 3, 5]) {
      for (const round of many(tier)) {
        const told = round.steps.filter((s) => s.kind === 'page' || (s.kind === 'ask' && tier !== 5));
        expect(told.map((s) => s.kind !== 'tell' && s.page)).toEqual([0, 1, 2, 3]);
        expect(round.steps.filter((s) => s.kind === 'ask')).toHaveLength(1);
        expect(round.steps.at(-1)!.kind === 'tell').toBe(tier === 5);
      }
    }
  });

  it('never offers a word that would fit as well, or gives the answer away', () => {
    for (const [tier, pool] of [[1, FEELINGS], [2, SAYINGS]] as const) {
      for (const round of many(tier)) {
        const right = round.answer[0] as TalkWordId;
        const never = pool.find((s) => s.answer === right)!.never;
        for (const c of round.choices) {
          if (c.id === right) continue;
          expect(never).not.toContain(c.id);
          expect(isAlike(c.id as TalkWordId, right)).toBe(false);
        }
        const ask = round.steps.find((s) => s.kind === 'ask')!;
        const before = spokenStep(round, ask).split(round.prompt)[0].toLowerCase();
        expect(before).not.toContain(TALK_WORDS[right].label.toLowerCase().replace(/\W+$/, ''));
      }
    }
  });

  it('does not read the order out', () => {
    for (const round of many(4)) expect(spokenStep(round, round.steps[0])).toBe(round.prompt);
  });

  it('has enough wrong pictures from other stories, and a name for parents', () => {
    for (const s of STORIES) {
      expect(s.notThird.length, s.id).toBeGreaterThanOrEqual(4);
      expect(s.notThird.every(([id]) => id !== s.id), s.id).toBe(true);
      expect(new Set([s.why.answer, ...s.why.wrong]).size).toBe(3);
      expect(KIND_NAMES.story).toHaveProperty(s.id);
    }
  });

  it('does not tell the same story twice running', () => {
    for (let tier = 1; tier <= 5; tier++) {
      let round = generateStoryRound(tier);
      for (let i = 0; i < 100; i++) {
        const next = generateStoryRound(tier, round);
        expect(next.key).not.toBe(round.key);
        round = next;
      }
    }
  });
});
