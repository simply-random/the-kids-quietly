import { afterEach, describe, expect, it } from 'vitest';
import { generateNumbersRound } from '../games/numbers/engine';
import { numbersTeacher } from '../games/numbers/teach';
import { generateMeasureRound } from '../games/measure/engine';
import { measureTeacher } from '../games/measure/teach';
import { generatePatternRound } from '../games/patterns/engine';
import { patternsTeacher } from '../games/patterns/teach';
import { generateShapesRound, type ShapesRound } from '../games/shapes/engine';
import { layOn, shadowOf, shapesTeacher } from '../games/shapes/teach';
import { generateShopRound } from '../games/shop/engine';
import { pairId, shopTeacher } from '../games/shop/teach';
import { generateChineseRound, type ChineseRound } from '../games/chinese/engine';
import { chineseTeacher } from '../games/chinese/teach';
import { generateLettersRound, type LettersRound } from '../games/letters/engine';
import { lettersTeacher } from '../games/letters/teach';
import { generateStoryRound, type StoryRound } from '../games/story/engine';
import { storyTeacher } from '../games/story/teach';
import { generateTalkRound, type TalkRound } from '../games/talk/engine';
import { talkTeacher } from '../games/talk/teach';
import { generateDrawRound } from '../games/draw/engine';
import { drawTeacher } from '../games/draw/teach';
import { generateEchoRound, type EchoRound } from '../games/echo/engine';
import { echoTeacher } from '../games/echo/teach';
import { createMemoryDeck, type MemoryDeck } from '../games/memory/engine';
import { memoryHint, memoryTeacher } from '../games/memory/teach';
import { generateSortingRound, type SortingRound } from '../games/sorting/engine';
import { sortingTeacher } from '../games/sorting/teach';
import { HELP_TIPS } from '../shared/helpTips';
import { setLang, t, tx } from '../shared/i18n';
import { getGameMeta, type GameId } from '../shared/stages';
import { TALK_WORDS, type TalkWordId } from '../shared/TalkPictures';
import { LAST_HINT, type Teacher, type Tip } from '../shared/teaching';

const label = (id: string) => t(TALK_WORDS[id as TalkWordId].label);
const tiles = (all: readonly unknown[]) => all.map((_, i) => i);

interface Checked<R, C> {
  teacher: Teacher<R, C>;
  make: (tier: number) => R;
  /** Everything a child could choose now. */
  choices: (round: R, used: readonly C[]) => readonly C[];
  /** The answer in words or numbers, if it could be given away by saying it. */
  answer?: (round: R, used: readonly C[]) => string | undefined;
  /** What the child can see or hear anyway, where the answer may be named too. */
  given?: (round: R) => string;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const GAMES: Partial<Record<GameId, Checked<any, any>>> = {
  numbers: {
    teacher: numbersTeacher,
    make: (tier) => generateNumbersRound(tier),
    choices: (r) => r.quiz?.choices ?? Array.from({ length: 21 }, (_, i) => String(i)).filter((n) => Number(n) > r.starting),
    // Going through 10 can pass the same number on the way: 13 − 8 is 3 less, then 5.
    answer: (r) => (r.tier === 5 || (r.tier === 8 && Number(r.quiz?.answer) < 20) ? undefined : r.quiz?.answer),
    given: (r) => `${r.quiz.question} ${r.quiz.prompt} ${r.quiz.groups ? r.quiz.choices.join(' ') : ''}`,
  },
  measure: {
    teacher: measureTeacher,
    make: (tier) => generateMeasureRound(tier),
    choices: (r) => r.choices,
    // Three coins can be worth 3¢, and a pencil can start at its own length.
    answer: (r) => (r.scene.kind === 'pickCoin' || r.scene.cents === 50 || r.scene.kind === 'lengths' || r.key === 'more' ? undefined : r.answer),
    given: (r) => r.prompt,
  },
  patterns: {
    teacher: patternsTeacher,
    make: (tier) => generatePatternRound(tier),
    choices: (r) => r.choices.map((c: { id: string }) => c.id),
    answer: (r) => r.answer.label,
    // The size of a jump can happen to be the answer too: 8 less than 16.
    given: (r) => r.choices.map((c: { label?: string }) => Math.abs(Number(c.label) - Number(r.sequence.at(-1)!.label))).join(' '),
  },
  shapes: {
    teacher: shapesTeacher,
    make: (tier) => generateShapesRound(tier),
    choices: (r: ShapesRound, used) =>
      r.mode === 'mirror'
        ? r.puzzles[used.length].choices.map((c) => c.id)
        : r.pieces
            .filter((p) => !used.map(shadowOf).includes(p.id))
            .flatMap((p) => r.shadows.flatMap((s) => [layOn(p.id, s.id, false), layOn(p.id, s.id, true)])),
  },
  shop: {
    teacher: shopTeacher,
    make: (tier) => generateShopRound(tier),
    choices: (r) => (r.scene.kind === 'pickTwo' ? r.choices.flatMap((a: string) => r.choices.filter((b: string) => b !== a).map((b: string) => pairId([a, b]))) : r.choices),
    answer: (r) => (r.scene.kind === 'save' || r.scene.kind === 'plan' ? r.answer : undefined),
    given: (r) => r.prompt,
  },
  letters: {
    teacher: lettersTeacher,
    make: (tier) => generateLettersRound(tier),
    choices: (r: LettersRound, used) => tiles(r.tiles).filter((i) => !used.includes(i)),
    answer: (r: LettersRound, used) => {
      if (r.mode === 'sentence') return undefined;
      const letter = r.mode === 'first' ? r.answer[0] : r.mode === 'build' ? r.answer[used.length] : r.answer;
      // "a" and "I" are words of their own.
      return letter === 'a' || letter === 'i' ? undefined : letter;
    },
    given: (r: LettersRound) => (r.mode === 'match' || r.mode === 'case' ? r.shown! : r.mode === 'rhyme' ? r.tiles.join(' ') : ''),
  },
  chinese: {
    teacher: chineseTeacher,
    make: (tier) => generateChineseRound(tier),
    choices: (r: ChineseRound, used) => tiles(r.choices).filter((i) => !used.includes(i)),
    answer: (r: ChineseRound) => (r.mode === 'build' ? undefined : r.key),
    given: (r: ChineseRound) => (r.mode === 'find' || r.mode === 'match' ? r.key : ''),
  },
  talk: {
    teacher: talkTeacher,
    make: (tier) => generateTalkRound(tier),
    choices: (r: TalkRound) => r.choices,
    answer: (r: TalkRound) => (r.mode === 'build' ? undefined : label(r.answer[0])),
    given: (r: TalkRound) => (r.mode === 'find' ? label(r.answer[0]) : (r.scene ?? '')),
  },
  story: {
    teacher: storyTeacher,
    make: (tier) => generateStoryRound(tier),
    choices: (r: StoryRound, used) => r.choices.map((c) => c.id).filter((id) => !used.includes(id)),
    answer: (r: StoryRound) => (r.mode === 'feel' || r.mode === 'say' ? label(r.answer[0]) : r.mode === 'why' ? t(r.answer[0] as 'Pip was muddy.') : undefined),
  },
  sorting: {
    teacher: sortingTeacher,
    make: (tier) => generateSortingRound(tier),
    choices: (r: SortingRound) => r.choices.map((c) => c.id),
    answer: (r: SortingRound) => (r.mode === 'grid' || r.mode === 'clues' ? undefined : r.mode === 'belong' ? undefined : tx(r.answer)),
  },
  memory: {
    // The lesson has the only fixed question; on a real board every card is fair.
    teacher: memoryTeacher,
    make: () => memoryTeacher.lesson(1)[0].round,
    choices: (r: MemoryDeck) => r.cards.map((c) => c.uid),
  },
  echo: {
    teacher: echoTeacher,
    make: (tier) => generateEchoRound(tier),
    choices: (r: EchoRound) => Array.from({ length: r.barCount }, (_, i) => i),
  },
  draw: {
    teacher: drawTeacher,
    make: (tier) => generateDrawRound(tier),
    choices: () => ['lost', 'away', 'done'],
  },
};

/** As words, so that "4" is not found inside "14". */
const plain = (text: string) => ` ${text.replace(/[^\p{L}\p{N}/.$¢’']+|[.]+(?!\d)/gu, ' ')} `.replace(/ +/g, ' ').toLowerCase();
const names = (text: string, part: string) => plain(text).includes(plain(part));
const spoken = (tip: Tip) => [tip.say, ...(typeof tip.voice === 'object' ? tip.voice : []).map((v) => v.text)];

/** Plays a round through: every wrong choice, every hint, and the reason at the end. */
function play<R, C>({ teacher, choices }: Checked<R, C>, round: R) {
  const mistakes: { tip: Tip; choice: C; used: readonly C[] }[] = [];
  const hints: { tip: Tip; step: number; used: readonly C[] }[] = [];
  const onward: Tip[] = [];
  let used: readonly C[] = [];
  const needed = teacher.needed?.(round) ?? 1;
  while (used.length < needed) {
    const now = used;
    const all = choices(round, now);
    for (const choice of all) if (!teacher.isRight(round, choice, now)) mistakes.push({ tip: teacher.mistake(round, choice, now), choice, used: now });
    for (let step = 1; step <= LAST_HINT; step++) hints.push({ tip: teacher.hint(round, step, now), step, used: now });
    const right = all.find((c) => teacher.isRight(round, c, now));
    expect(right, `nothing is right in ${JSON.stringify(round)}`).toBeDefined();
    used = [...now, right!];
    const tip = used.length < needed && teacher.onward?.(round, used);
    if (tip) onward.push(tip);
  }
  return { mistakes, hints, onward, reason: teacher.reason(round, used), used };
}

afterEach(() => setLang('en'));

it('points at the right row in Memory Garden', () => {
  const deck = createMemoryDeck(4);
  deck.cards.forEach((card, i) => expect(memoryHint(deck, 2, card).say).toContain(`row ${Math.floor(i / 4) + 1},`));
});

for (const [id, game] of Object.entries(GAMES)) {
  const { name, maxTier } = getGameMeta(id as GameId);
  const tiers = Array.from({ length: maxTier }, (_, i) => i + 1);
  const { teacher } = game;

  describe(`${name} teaches`, () => {
    it('every level in a few steps, ending with one the child can do', () => {
      for (const tier of tiers) {
        const from = teacher.lessonFor?.(tier) ?? tier;
        // A shared lesson comes from the first level that needs it.
        expect(from).toBeLessThanOrEqual(tier);
        expect(teacher.lessonFor?.(from) ?? from).toBe(from);
        const steps = teacher.lesson(from);
        expect(steps.length).toBeGreaterThanOrEqual(3);
        expect(steps.length).toBeLessThanOrEqual(5);
        expect(steps.filter((s) => s.task)).toEqual([steps.at(-1)]);
        const { mistakes, reason } = play(game, steps.at(-1)!.round);
        expect(mistakes.length, `level ${tier}`).toBeGreaterThan(0);
        expect(reason.say).not.toBe('');
      }
    });

    it('from mistakes and hints, and keeps the answer for the last hint', () => {
      for (const tier of tiers) {
        for (let i = 0; i < 120; i++) {
          const round = game.make(tier);
          const { mistakes, hints, reason, used } = play(game, round);
          for (const text of [...mistakes, ...hints].map((m) => m.tip.say).concat(reason.say)) {
            expect(text).not.toMatch(/\{|undefined|NaN/);
            // Three lines on a small phone.
            expect(text.length, text).toBeLessThanOrEqual(112);
          }
          const early = [...mistakes, ...hints.filter((h) => h.step < LAST_HINT)];
          for (const { tip, used: now } of early) {
            const answer = game.answer?.(round, now);
            if (!answer || (game.given && names(game.given(round), answer))) continue;
            expect(names(tip.say, answer), `${tip.say} (${answer})`).toBe(false);
          }
          for (const { tip, used: now } of hints.filter((h) => h.step === LAST_HINT)) {
            const answer = game.answer?.(round, now);
            if (answer) expect(names(tip.say, answer), `${tip.say} (${answer})`).toBe(true);
          }
          const last = game.answer?.(round, used.slice(0, -1));
          if (last) expect(names(reason.say, last), `${reason.say} (${last})`).toBe(true);
        }
      }
    });

    it('all in Chinese when the app is', () => {
      setLang('zh');
      for (const tier of tiers) {
        const from = teacher.lessonFor?.(tier) ?? tier;
        const said = teacher.lesson(from).flatMap(spoken);
        for (let i = 0; i < 40; i++) {
          const { mistakes, hints, onward, reason } = play(game, game.make(tier));
          said.push(...[...mistakes.map((m) => m.tip), ...hints.map((h) => h.tip), ...onward, reason].flatMap(spoken));
        }
        // Lengths are written in cm in both languages.
        for (const s of said) expect(s.replace(/ cm/g, '')).not.toMatch(id === 'letters' || id === 'draw' ? /[{}]/ : /[a-z{}]/i);
      }
    });

    it('with a tip for grown-ups at every level', () => expect(HELP_TIPS[id as GameId]).toHaveLength(maxTier));
  });
}
