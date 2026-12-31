import { afterEach, describe, expect, it } from 'vitest';
import {
  FEELINGS,
  FIND_WORDS,
  generateTalkRound,
  isAlike,
  isRightTap,
  MESSAGES,
  QUESTIONS,
  SAYINGS,
  STORIES,
  type QuestionKind,
} from '../games/talk/engine';
import { setLang, t } from '../shared/i18n';
import { hasPicture, TALK_WORDS, type TalkWordId } from '../shared/TalkPictures';

afterEach(() => setLang('en'));

describe('Say It with Pictures engine', () => {
  it('can always be solved, with one right picture at each step and nothing twice running', () => {
    for (let tier = 1; tier <= 5; tier++) {
      let last: ReturnType<typeof generateTalkRound> | undefined;
      for (let n = 0; n < 600; n++) {
        const round = generateTalkRound(tier, last);
        if (last) expect(round.key).not.toBe(last.key);
        if (last && round.scene) expect(round.scene).not.toBe(last.scene);
        last = round;
        expect(new Set(round.choices).size).toBe(round.choices.length);
        expect(round.choices).toHaveLength(tier <= 3 ? 3 : tier === 4 ? round.answer.length + 3 : 4);
        round.answer.forEach((_, placed) =>
          expect(round.choices.filter((c) => isRightTap(round, placed, c))).toHaveLength(1),
        );
        expect(round.choices.some((c) => isRightTap(round, round.answer.length, c))).toBe(false);
      }
    }
  });

  it('never offers another choice that could also be right', () => {
    for (let n = 0; n < 3000; n++) {
      const round = generateTalkRound((n % 4) + 1);
      const wrong = round.choices.filter((c) => !round.answer.includes(c));
      for (const w of wrong) for (const a of round.answer) expect(isAlike(w, a), `${w} ${a}`).toBe(false);
      const scenes = round.mode === 'feel' ? FEELINGS : round.mode === 'say' ? SAYINGS : [];
      const entry = scenes.find((s) => s.answer === round.key);
      if (entry) for (const w of wrong) expect(entry.never).not.toContain(w);
      if (round.answer.includes('me') || round.answer.includes('you')) {
        expect(round.choices).toEqual(expect.arrayContaining(['me', 'you']));
      }
    }
  });

  it('has a different picture for every word', () => {
    const ids = Object.keys(TALK_WORDS) as TalkWordId[];
    expect(ids.filter((id) => !hasPicture(id))).toEqual([]);
    const emoji = ids.map((id) => TALK_WORDS[id]).flatMap((w) => ('emoji' in w ? [w.emoji + ('corner' in w ? w.corner : '')] : []));
    expect(new Set(emoji).size).toBe(emoji.length);
    expect(new Set(FIND_WORDS).size).toBe(FIND_WORDS.length);
  });

  it('keeps message pictures in the order the sentence says them in Chinese', () => {
    setLang('zh');
    for (const m of MESSAGES) {
      const sentence = t(m.sentence);
      const at = m.words.map((w) => sentence.indexOf(t(TALK_WORDS[w].label)));
      expect(at, sentence).not.toContain(-1);
      expect([...at].sort((a, b) => a - b), sentence).toEqual(at);
    }
  });

  it('tells stories whose five answers are all different', () => {
    const kinds = Object.keys(QUESTIONS) as QuestionKind[];
    for (const s of STORIES) expect(new Set(kinds.map((k) => s[k])).size, s.text).toBe(kinds.length);
  });
});
