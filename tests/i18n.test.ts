import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { generateChineseRound } from '../games/chinese/engine';
import { generateClockRound } from '../games/clock/engine';
import { generateDrawRound } from '../games/draw/engine';
import { generateLettersRound } from '../games/letters/engine';
import { generateMeasureRound } from '../games/measure/engine';
import { generateNumbersRound } from '../games/numbers/engine';
import { generatePatternRound } from '../games/patterns/engine';
import { generateShapesRound } from '../games/shapes/engine';
import { generateShopRound } from '../games/shop/engine';
import { generateSortingRound, KINDS } from '../games/sorting/engine';
import { generateStoryRound, spokenStep } from '../games/story/engine';
import { generateTalkRound } from '../games/talk/engine';
import { OFF_SCREEN_IDEAS } from '../shared/endings';
import { getLang, setLang, t, tx } from '../shared/i18n';
import { zh } from '../shared/locales/zh';
import { AVATARS, childName, getActiveProfile } from '../shared/profiles';
import { GAME_CATALOG, STAGE_LIST, TOPICS } from '../shared/stages';

const slots = (s: string) => new Set(s.match(/\{\w+\}/g) ?? []);
const textsIn = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsIn) : [];

afterEach(() => setLang('en'));

describe('Languages', () => {
  it('starts in English, and fills in names', () => {
    expect(getLang()).toBe('en');
    expect(t('Remove {name}', { name: 'Mia' })).toBe('Remove Mia');
    setLang('zh');
    expect(t('Remove {name}', { name: 'Mia' })).toBe('移除Mia');
    expect(tx('Not in the list')).toBe('Not in the list');
    expect(tx('toString')).toBe('toString');
  });

  it('keeps every {slot} in the translation, and invents none', () => {
    for (const [en, text] of Object.entries(zh)) {
      expect([...slots(text)].sort(), en).toEqual([...slots(en)].sort());
      if (en !== ' ') expect(text.trim(), en).not.toBe('');
    }
  });

  it('covers text that comes from lists', () => {
    const fromLists = [
      ...GAME_CATALOG.flatMap((g) => [g.name, g.shortName, g.intro, ...g.tierLabels, ...g.skills]),
      ...TOPICS.map((topic) => topic.name),
      ...STAGE_LIST.flatMap((s) => [s.label, s.description]),
      ...Object.values(OFF_SCREEN_IDEAS).flat(),
      ...AVATARS.map((a) => a.label),
      ...Object.values(KINDS).flatMap((k) => k.map((o) => o.id)),
      ...['circle', 'square', 'triangle', 'star', 'diamond', 'big', 'small', 'solid', 'striped', 'open'],
      ...['memory', 'shapes'].flatMap((g) =>
        [...readFileSync(`games/${g}/engine.ts`, 'utf8').matchAll(/label: '(\w+)'/g)].map((m) => m[1]),
      ),
    ];
    expect(fromLists.filter((s) => !Object.hasOwn(zh, s))).toEqual([]);
  });

  it('leaves no English in the questions, except where English is the lesson', () => {
    setLang('zh');
    const english = /[a-z]{2,}/i;
    for (let i = 0; i < 40; i++) {
      for (let tier = 1; tier <= 12; tier++) {
        const numbers = generateNumbersRound(tier);
        const quiz = { ...numbers.quiz };
        const said = [
          ...textsIn({ ...numbers, quiz: undefined }).filter((s) => / /.test(s)),
          ...textsIn(quiz).filter((s) => / /.test(s)),
          generateLettersRound(Math.min(tier, 9)).textPrompt,
          generateChineseRound(Math.min(tier, 5)).textPrompt,
          ...textsIn(generateClockRound(Math.min(tier, 6))).filter((s) => / /.test(s)),
          generatePatternRound(Math.min(tier, 5)).spokenPrompt,
          generateShapesRound(Math.min(tier, 5)).spokenPrompt,
          generateSortingRound(Math.min(tier, 6)).prompt,
          ...(generateSortingRound(Math.min(tier, 6)).clues ?? []),
          generateMeasureRound(Math.min(tier, 6)).prompt,
          generateShopRound(Math.min(tier, 6)).prompt,
          generateDrawRound(Math.min(tier, 5)).prompt,
          ...[generateStoryRound(Math.min(tier, 5))].flatMap((r) => r.steps.map((s) => spokenStep(r, s))),
          generateTalkRound(Math.min(tier, 5)).spokenPrompt,
          generateTalkRound(Math.min(tier, 5)).spokenAnswer,
        ];
        for (const s of said) expect(s).not.toMatch(english);
      }
    }
  });

  it('has no English text left unwrapped on screen', () => {
    const files = ['hub', 'shared', 'games'].flatMap((dir) =>
      (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx')).map((f) => `${dir}/${f}`),
    );
    expect(files.length).toBeGreaterThan(15);
    const bare = files.flatMap((f) => {
      const code = readFileSync(f, 'utf8');
      return [
        ...code.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]*[A-Za-z]{2}[^"]*)"/g),
        ...code.matchAll(/^\s*([A-Z][a-z]+(?: [\w’'&;,.]+)+)\s*$/gm),
        ...code.matchAll(/<(?:span|p|h1|h2|strong|button)[^<>]*>\s*([A-Z][A-Za-z ,.&;’!?-]+)\s*</g),
      ].map((m) => `${f}: ${m[1]}`);
    });
    expect(bare).toEqual([]);
  });

  it('shows an unnamed child in the current language and never changes a real name', () => {
    const child = getActiveProfile();
    expect(childName(child)).toBe('Little Explorer');
    setLang('zh');
    expect(childName(child)).toBe('小小探险家');
    expect(childName({ ...child, name: 'Fox' })).toBe('Fox');
  });
});
