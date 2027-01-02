import { joinList, t, tx } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import type { PatternRound, PatternToken } from './engine';

const PERIOD = { AB: 2, ABC: 3, AABB: 4 } as const;
const kindOf = (round: PatternRound) => (round.key ?? 'AB') as keyof typeof PERIOD;
/** How many cars until the pattern starts again. */
export const period = (round: PatternRound): number => (round.tier < 4 ? PERIOD[kindOf(round)] : 0);

const isNumbers = (round: PatternRound) => round.tier >= 4;
const nameOf = (token: PatternToken): string => token.label ?? tx(token.shape);
/** The whole train, with the missing car in its place. */
export const fullTrain = (round: PatternRound): PatternToken[] => {
  const gap = round.gap ?? round.sequence.length;
  return [...round.sequence.slice(0, gap), round.answer, ...round.sequence.slice(gap)];
};
const list = (tokens: readonly PatternToken[]): string => joinList(tokens.map(nameOf));
const valueOf = (token: PatternToken): number => Number(token.label);

const CIRCLE: PatternToken = { id: 'coral-circle', color: '#e07a5f', shape: 'circle' };
const SQUARE: PatternToken = { id: 'blue-square', color: '#5b8def', shape: 'square' };
const STAR: PatternToken = { id: 'gold-star', color: '#eab308', shape: 'star' };
const TRIANGLE: PatternToken = { id: 'green-triangle', color: '#3d9970', shape: 'triangle' };
const number = (n: number): PatternToken => ({ id: `num-${n}`, color: '#5b8def', shape: 'square', label: String(n) });

const train = (tier: number, key: string, cars: PatternToken[], gap: number, wrong: PatternToken[]): PatternRound => ({
  tier,
  key,
  sequence: cars.filter((_, i) => i !== gap),
  gap,
  answer: cars[gap],
  choices: [wrong[0], cars[gap], ...wrong.slice(1)],
  spokenPrompt: '',
});
const numbers = (tier: number, key: string, all: number[], wrong: number[]) => train(tier, key, all.map(number), all.length - 1, wrong.map(number));

function lesson(tier: number): LessonStep<PatternRound>[] {
  const yourTurn = (round: PatternRound, say: string): LessonStep<PatternRound> => ({ say, round, task: true });
  switch (tier) {
    case 1: {
      const r = train(1, 'AB', [CIRCLE, SQUARE, CIRCLE, SQUARE, CIRCLE], 4, [SQUARE, STAR]);
      return [
        { say: t('Say the train cars out loud: {list}.', { list: list(r.sequence) }), round: r },
        { say: t('They take turns. After a {a} comes a {b}, every time.', { a: nameOf(SQUARE), b: nameOf(CIRCLE) }), round: r, show: true },
        { say: t('So the next car is a {a}.', { a: nameOf(CIRCLE) }), round: r, solved: true },
        yourTurn(train(1, 'AB', [STAR, TRIANGLE, STAR, TRIANGLE, STAR], 4, [TRIANGLE, CIRCLE]), t('Your turn! Say the cars out loud. Which one comes next?')),
      ];
    }
    case 2: {
      const r = train(2, 'ABC', [CIRCLE, SQUARE, STAR, CIRCLE, SQUARE, STAR], 5, [CIRCLE, SQUARE]);
      const two = train(2, 'AABB', [CIRCLE, CIRCLE, STAR, STAR, CIRCLE, CIRCLE], 5, [STAR, SQUARE]);
      return [
        { say: t('This pattern has three parts: {list}. Then it starts again.', { list: list([CIRCLE, SQUARE, STAR]) }), round: r, show: true },
        { say: t('So the next car is a {a}.', { a: nameOf(STAR) }), round: r, solved: true },
        { say: t('Here they come in twos: two of these, and then two of those.'), round: two, solved: true },
        yourTurn(train(2, 'ABC', [TRIANGLE, CIRCLE, SQUARE, TRIANGLE, CIRCLE, SQUARE], 5, [TRIANGLE, CIRCLE]), t('Your turn! Find where the pattern starts again. What comes next?')),
      ];
    }
    case 3: {
      const r = train(3, 'AB', [STAR, SQUARE, STAR, SQUARE, STAR, SQUARE], 2, [SQUARE, CIRCLE]);
      return [
        { say: t('One car is missing from the middle. First look at the cars that are there.'), round: r },
        { say: t('They take turns: {list}, and again.', { list: list([STAR, SQUARE]) }), round: r, show: true },
        { say: t('A {a} fits in the gap. Say the whole train to check it.', { a: nameOf(STAR) }), round: r, solved: true },
        yourTurn(train(3, 'ABC', [CIRCLE, TRIANGLE, STAR, CIRCLE, TRIANGLE, STAR], 1, [STAR, CIRCLE]), t('Your turn! Look at the end of the train. What goes in the gap?')),
      ];
    }
    case 4: {
      const r = numbers(4, '+5', [5, 10, 15, 20, 25], [30, 21]);
      return [
        { say: t('How do you get from one number to the next? Look at 5 and 10.'), round: r },
        { say: t('Every jump is 5 more. We are counting by fives.'), round: r, show: true },
        { say: t('5 more than 20 is 25.'), round: r, solved: true },
        yourTurn(numbers(4, '+2', [4, 6, 8, 10, 12], [14, 11]), t('Your turn! How big is each jump? Then do one more.')),
      ];
    }
    default: {
      const r = numbers(5, 'growing', [1, 2, 4, 7, 11], [9, 13]);
      const down = numbers(5, '-3', [20, 17, 14, 11, 8], [10, 6]);
      return [
        { say: t('Look at the jumps here. They are not all the same.'), round: r },
        { say: t('The jumps grow: 1 more, 2 more, 3 more. So the next one is 4 more.'), round: r, show: true },
        { say: t('4 more than 7 is 11.'), round: r, solved: true },
        { say: t('Some patterns go down. Here each number is 3 less.'), round: down, solved: true },
        yourTurn(numbers(5, 'growing', [3, 4, 6, 9, 13], [11, 15]), t('Your turn! Write down the jumps. What is the next one?')),
      ];
    }
  }
}

const sayJump = (by: number): string => (by < 0 ? t('{n} less', { n: -by }) : t('{n} more', { n: by }));

function mistake(round: PatternRound, choice: string): Tip {
  const token = round.choices.find((c) => c.id === choice)!;
  if (!isNumbers(round)) return { say: t('Say the train out loud with a {a} in the gap. Does it still fit?', { a: nameOf(token) }) };
  const last = round.sequence[round.sequence.length - 1];
  const jump = valueOf(token) - valueOf(last);
  return {
    say: round.key === 'growing'
      ? t('That is {jump}. Look at how the jumps grow: 1, 2, 3.', { jump: sayJump(jump) })
      : t('From {a} that is {jump}. Are the other jumps like that too?', { a: nameOf(last), jump: sayJump(jump) }),
    show: true,
  };
}

function hint(round: PatternRound, step: number): Tip {
  const { answer, sequence } = round;
  const last = step >= LAST_HINT;
  if (!isNumbers(round)) {
    if (step === 1) return { say: t('Point at each car and say it out loud, from the start of the train.') };
    if (!last) {
      const unit = fullTrain(round).slice(0, period(round));
      if (kindOf(round) === 'AABB') return { say: t('They come in twos. Which one is still alone?') };
      return { say: t('The same {n} come again and again: {list}.', { n: unit.length, list: list(unit) }) };
    }
    return { say: t('A {a} goes here. Tap it!', { a: nameOf(answer) }) };
  }
  const end = sequence[sequence.length - 1];
  if (step === 1) return { say: t('How do you get from each number to the next one? Look at the jumps.'), show: false };
  if (!last) {
    return round.key === 'growing'
      ? { say: t('The jumps are 1, 2, and 3. The next jump is one bigger. Start at {a}.', { a: nameOf(end) }) }
      : { say: t('Every jump is {jump}. Do that once more from {a}.', { jump: sayJump(Number(round.key)), a: nameOf(end) }) };
  }
  return { say: t('The answer is {n}. Tap it!', { n: nameOf(answer) }) };
}

function reason(round: PatternRound): Tip {
  const all = fullTrain(round);
  if (!isNumbers(round)) {
    if (kindOf(round) === 'AABB') return { say: t('Yes! Two of each, every time: {list}.', { list: list(all) }) };
    return { say: t('Yes! {list}, and then it starts again.', { list: list(all.slice(0, period(round))) }) };
  }
  return round.key === 'growing'
    ? { say: t('Yes! The jumps grow by one each time: {list}.', { list: list(all) }) }
    : { say: t('Yes! Each one is {jump}: {list}.', { jump: sayJump(Number(round.key)), list: list(all) }) };
}

export const patternsTeacher: Teacher<PatternRound> = {
  lesson,
  isRight: (round, choice) => choice === round.answer.id,
  mistake,
  hint,
  reason,
};
