import { describe, expect, it } from 'vitest';
import {
  BUILD_WORDS,
  generateChineseRound,
  isRightTap,
  isUnfairPair,
  PICTURE_WORDS,
  tapsNeeded,
  TONE_GROUPS,
} from '../games/chinese/engine';
import { pickMandarinVoice } from '../shared/audio';

/** Pinyin without its tone marks. */
const syllable = (pinyin: string) => pinyin.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '');

describe('Chinese Words engine', () => {
  it('can always be solved, with one right choice and never the same word twice running', () => {
    for (let tier = 1; tier <= 4; tier++) {
      let last: string | undefined;
      for (let n = 0; n < 500; n++) {
        const round = generateChineseRound(tier, last);
        expect(round.key).not.toBe(last);
        last = round.key;
        expect(new Set(round.choices).size).toBe(round.choices.length);
        expect(round.choices).toHaveLength(tier <= 2 ? 3 : tier === 3 ? 4 : round.key.length + 3);
        for (let placed = 0; placed < tapsNeeded(round); placed++) {
          expect(round.choices.filter((c) => isRightTap(round, placed, c))).toHaveLength(1);
        }
        expect(round.choices.some((c) => isRightTap(round, tapsNeeded(round), c))).toBe(false);
        expect(round.spokenPrompt).toContain(round.key);
      }
    }
  });

  it('never offers two pictures or characters that could both seem right', () => {
    for (let n = 0; n < 1000; n++) {
      const { choices } = generateChineseRound((n % 2) + 1);
      for (const a of choices) for (const b of choices) if (a !== b) expect(isUnfairPair(a, b)).toBe(false);
    }
    expect(isUnfairPair('雨', '云')).toBe(true);
    expect(isUnfairPair('鱼', '鲸鱼')).toBe(true);
  });

  it('puts the other tones of a syllable next to the answer, and no exact soundalikes anywhere', () => {
    const all = TONE_GROUPS.flat();
    expect(new Set(all.map((c) => c.pinyin)).size).toBe(all.length);
    expect(new Set(all.map((c) => c.word)).size).toBe(all.length);
    for (const group of TONE_GROUPS) {
      expect(group.length).toBeGreaterThan(1);
      expect(new Set(group.map((c) => syllable(c.pinyin))).size).toBe(1);
      for (const c of group) {
        expect(c.context.endsWith(`的${c.word}`)).toBe(true);
        expect(c.context.slice(0, -2)).toContain(c.word);
        const round = generateChineseRound(3, undefined, Math.random, c.word);
        for (const other of group) expect(round.choices).toContain(other.word);
      }
    }
  });

  it('lists each word once and gives shared words the same pinyin', () => {
    for (const list of [PICTURE_WORDS, BUILD_WORDS]) expect(new Set(list.map((w) => w.word)).size).toBe(list.length);
    const pinyin = new Map<string, string>();
    for (const w of [...PICTURE_WORDS, ...TONE_GROUPS.flat(), ...BUILD_WORDS]) {
      expect(w.word).toMatch(/^[\u4e00-\u9fff]+$/);
      expect(pinyin.get(w.word) ?? w.pinyin).toBe(w.pinyin);
      pinyin.set(w.word, w.pinyin);
    }
  });
});

describe('Mandarin voice', () => {
  const voice = (lang: string, localService = true) => ({ lang, localService });

  it('prefers a voice on the device, then a mainland one', () => {
    const pick = (...v: ReturnType<typeof voice>[]) => pickMandarinVoice(v)?.lang;
    expect(pick(voice('en-US'), voice('zh-TW'), voice('zh-CN'))).toBe('zh-CN');
    expect(pick(voice('zh-CN', false), voice('zh-TW'))).toBe('zh-TW');
    expect(pick(voice('zh_CN_#Hans'))).toBe('zh_CN_#Hans');
    expect(pick(voice('cmn-Hans-CN'))).toBe('cmn-Hans-CN');
  });

  it('never uses Cantonese, Japanese or English instead', () => {
    expect(pickMandarinVoice([voice('zh-HK'), voice('yue-HK'), voice('zh-yue'), voice('ja-JP'), voice('en-US')])).toBeUndefined();
  });
});
