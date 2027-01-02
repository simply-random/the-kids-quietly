import { t, type TextKey } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { checkCount, type NumbersRound } from './engine';
import { fractionValue, type Quiz } from './quiz';

const PLACES = [100, 10, 1] as const;
const digit = (n: number, place: number) => Math.floor(n / place) % 10;
const numbersIn = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
/** 524, 324, 284, 279: taking away 245 a place at a time. */
function takeInParts(a: number, b: number): string {
  const out = [a];
  for (const p of PLACES) if (digit(b, p)) out.push(out[out.length - 1] - digit(b, p) * p);
  return out.join(', ');
}
/** 60 + 12: what the tens make, and what the ones make. */
const addInParts = (a: number, b: number): string =>
  PLACES.map((p) => (digit(a, p) + digit(b, p)) * p).filter(Boolean).join(' + ');

// ---- Lessons ----

const base = { treatKind: 'berry', animalId: 'bear', key: '', target: 0, starting: 0 } as const;
const count = (target: number): NumbersRound => ({ ...base, tier: 1, mode: 'count', target, spokenPrompt: '' });
const toTen = (starting: number): NumbersRound => ({ ...base, tier: 4, mode: 'make10', target: 10, starting, spokenPrompt: '' });
const balance = (a: number, b: number, starting: number): NumbersRound => ({
  ...base, tier: 6, mode: 'balance', target: a + b, starting, leftSumLabel: `${a} + ${b}`, spokenPrompt: '',
});
const ask = (tier: number, key: string, question: string, prompt: string, answer: string | number, others: (string | number)[], more: Partial<Quiz> = {}): NumbersRound => ({
  ...base,
  tier,
  mode: 'quiz',
  key,
  spokenPrompt: prompt,
  quiz: {
    question,
    prompt,
    spoken: prompt,
    // In the middle, where it is neither the first nor the last to be tried.
    choices: [others[0], answer, ...others.slice(1)].map(String),
    answer: String(answer),
    key,
    ...more,
  },
});
const sum = (tier: number, key: string, a: number, b: number, others: number[]): NumbersRound =>
  ask(tier, key, `${a} + ${b}`, t('Add them up'), a + b, others, {
    picture: tier === 5 ? { kind: 'sum', a, b, op: '+' } : { kind: 'places', values: [a, b], op: '+' },
  });

function lesson(tier: number): LessonStep<NumbersRound>[] {
  const yourTurn = (round: NumbersRound, say: string): LessonStep<NumbersRound> => ({ say, round, task: true, show: false });
  switch (tier) {
    case 1: {
      const r = count(3);
      return [
        { say: t('The bear wants {n} treats. There is a dot for each one.', { n: 3 }), round: r, at: 0 },
        { say: t('Put in one at a time, and count: 1, 2, 3.'), round: r, at: 3 },
        { say: t('Every dot has a treat now. Then you tap the check mark.'), round: r, at: 3 },
        yourTurn(count(4), t('Your turn! Give the bear {n} treats, then tap the check mark.', { n: 4 })),
      ];
    }
    case 3: {
      const r = ask(3, 'most', '', t('Which group has the most?'), 7, [3, 5], { groups: true });
      return [
        { say: t('Here are three groups. Which one has the most?'), round: r },
        { say: t('Count each group: 3, 7, 5.'), round: r },
        { say: t('{n} is the biggest number, so this group has the most.', { n: 7 }), round: r, solved: true },
        yourTurn(ask(3, 'fewest', '', t('Which group has the fewest?'), 2, [6, 4], { groups: true }), t('Your turn! Fewest means the smallest number. Which group has the fewest?')),
      ];
    }
    case 4: {
      const r = toTen(6);
      return [
        { say: t('There are {n} in the bowl, and we want 10.', { n: 6 }), round: r, at: 6 },
        { say: t('Count on from 6: 7, 8, 9, 10.'), round: r, at: 10 },
        { say: t('That was {m} more. {n} and {m} make 10.', { n: 6, m: 4 }), round: r, at: 10 },
        yourTurn(toTen(7), t('Your turn! You have {n}. Add more until there are 10.', { n: 7 })),
      ];
    }
    case 5: {
      const r = sum(5, '8+5', 8, 5, [12, 14, 3]);
      return [
        { say: t('{a} + {b}. Start with the bigger number, {big}.', { a: 8, b: 5, big: 8 }), round: r, show: true },
        { say: t('{n} needs {m} more to make 10.', { n: 8, m: 2 }), round: r, show: true },
        { say: t('That leaves {m}. 10 and {m} is {sum}.', { m: 3, sum: 13 }), round: r, solved: true },
        yourTurn(sum(5, '9+4', 9, 4, [12, 14, 5]), t('Your turn! Make 10 first, and then add the rest.')),
      ];
    }
    case 6: {
      const r = balance(5, 4, 6);
      return [
        { say: t('Both sides have to be worth the same. One side is {a} + {b}.', { a: 5, b: 4 }), round: r, at: 6 },
        { say: t('{a} + {b} makes {sum}. The bowl only has {n}.', { a: 5, b: 4, sum: 9, n: 6 }), round: r, at: 6 },
        { say: t('Add {n} more. Now both sides make {sum}.', { n: 3, sum: 9 }), round: r, at: 9 },
        yourTurn(balance(3, 5, 6), t('Your turn! Make the bowl worth the same as {a} + {b}.', { a: 3, b: 5 })),
      ];
    }
    case 7: {
      const blocks = (n: number, others: number[]) => ask(7, 'blocks', '', t('How many cubes are there?'), n, others, { picture: { kind: 'blocks', value: n, asHelp: false } });
      const r = blocks(34, [43, 7, 44]);
      return [
        { say: t('Ten cubes stuck together make a rod. One rod is one ten.'), round: r },
        { say: t('Count the rods by tens: 10, 20, 30. Then the cubes: 31, 32, 33, 34.'), round: r },
        { say: t('{t} tens and {o} ones is {n}. The tens are written first.', { t: 3, o: 4, n: 34 }), round: r, solved: true },
        yourTurn(blocks(26, [62, 8, 36]), t('Your turn! Count the tens first, then the ones.')),
      ];
    }
    case 8: {
      const r = sum(8, 'carry', 47, 25, [62, 73, 71]);
      return [
        { say: t('Put the ones under the ones, and the tens under the tens.'), round: r, show: true },
        { say: t('Ones first: 7 + 5 is 12. That is 2 ones, and a new ten.'), round: r, show: true },
        { say: t('Now the tens: 4 and 2, and the new one, make 7. The answer is 72.'), round: r, solved: true },
        yourTurn(sum(8, 'carry', 36, 28, [54, 65, 63]), t('Your turn! Do the ones first. Do they make a new ten?')),
      ];
    }
    case 9: {
      const r = ask(9, 'h-blocks', '', t('How many cubes are there?'), 235, [253, 325, 335], { picture: { kind: 'blocks', value: 235, asHelp: false } });
      const parts = (h: number, te: number, o: number, others: number[]) =>
        ask(9, 'h-parts', '', t('Which number is {a} hundreds, {b} tens, and {c} ones?', { a: h, b: te, c: o }), h * 100 + te * 10 + o, others, {
          picture: { kind: 'places', values: [h * 100 + te * 10 + o] },
        });
      return [
        { say: t('The big square is 100 cubes. A rod is 10, and a small cube is 1.'), round: r },
        { say: t('{h} hundreds, {t} tens, and {o} ones: {n}.', { h: 2, t: 3, o: 5, n: 235 }), round: r, solved: true },
        { say: t('No tens at all? Then a 0 keeps their place: {n}.', { n: 204 }), round: parts(2, 0, 4, [24, 240, 304]), solved: true },
        yourTurn(parts(3, 0, 6, [36, 360, 406]), t('Your turn! Which number is {a} hundreds, {b} tens, and {c} ones?', { a: 3, b: 0, c: 6 })),
      ];
    }
    case 10: {
      const r = sum(10, 'h-carry', 263, 154, [317, 427, 407]);
      return [
        { say: t('Start with the ones: 3 + 4 is 7.'), round: r, show: true },
        { say: t('Now the tens: 6 + 5 is 11. Ten of them make a new hundred, and 1 ten is left.'), round: r, show: true },
        { say: t('Now the hundreds: 2 and 1, and the new one, make 4. The answer is 417.'), round: r, solved: true },
        yourTurn(sum(10, 'h-carry', 325, 148, [463, 483, 373]), t('Your turn! Go from the ones to the hundreds. What makes a new ten?')),
      ];
    }
    case 11: {
      const times = (rows: number, cols: number, others: number[]) =>
        ask(11, `${rows}x${cols}`, `${rows} × ${cols}`, t('{rows} rows of {cols}', { rows, cols }), rows * cols, others, { picture: { kind: 'rows', rows, cols } });
      const r = times(3, 4, [7, 16, 9]);
      return [
        { say: t('{a} × {b} means {a} rows of {b}.', { a: 3, b: 4 }), round: r },
        { say: t('Count a row at a time: 4, 8, 12.'), round: r },
        { say: t('{a} rows of {b} make {n}.', { a: 3, b: 4, n: 12 }), round: r, solved: true },
        yourTurn(times(4, 5, [9, 25, 15]), t('Your turn! Count {n} rows of {b}.', { n: 4, b: 5 })),
      ];
    }
    case 12: {
      const divide = (total: number, by: number, others: number[]) =>
        ask(12, `${total}d${by}`, `${total} ÷ ${by}`, t('Share {total} into {n} equal groups', { total, n: by }), total / by, others, {
          picture: { kind: 'rows', rows: by, cols: total / by, asHelp: true },
        });
      const r = divide(12, 3, [3, 5, 6]);
      return [
        { say: t('{total} ÷ {n} means sharing {total} into {n} equal groups.', { total: 12, n: 3 }), round: r },
        { say: t('Each row is a group. They all get the same.'), round: r, show: true },
        { say: t('{n} × {each} is {total}, so each group gets {each}.', { n: 3, each: 4, total: 12 }), round: r, solved: true },
        yourTurn(divide(15, 5, [5, 4, 2]), t('Your turn! {n} times what makes {total}?', { n: 5, total: 15 })),
      ];
    }
    case 13: {
      const shaded = (answer: string, others: string[]) => ask(13, 'shaded', '', t('How much is shaded?'), answer, others, { picture: { kind: 'fraction', value: answer } });
      const r = shaded('3/4', ['1/4', '3/5', '1/3']);
      return [
        { say: t('The bar is cut into 4 equal parts. So 4 is the bottom number.'), round: r },
        { say: t('3 parts are shaded. So 3 is the top number: 3/4.'), round: r, solved: true },
        { say: t('Cut every part in two, and it is still just as much. 1/2 is worth the same as 2/4.'), round: ask(13, 'equal', '1/2', t('Which is worth the same?'), '2/4', ['1/4', '3/4', '1/3']), solved: true },
        yourTurn(shaded('2/5', ['3/5', '2/3', '2/6']), t('Your turn! How much is shaded? Count all the parts, then the shaded ones.')),
      ];
    }
    default: {
      const r = ask(14, 'times-minus', '', t('There are {a} bags with {b} {thing} in each. {c} {thing} are given away. How many {thing} are left?', { a: 3, b: 4, c: 2, thing: t('apples') }), 10, [12, 14, 5], { parts: [3, 4, 2] });
      const mine = ask(14, 'times-plus', '', t('A shelf has {a} rows of {b} {thing}, and {c} more on top. How many {thing} are there?', { a: 2, b: 5, c: 3, thing: t('books') }), 13, [10, 7, 30], { parts: [2, 5, 3] });
      return [
        { say: t('A story can have two steps. Find what happens first.'), round: r },
        { say: t('First, how many in all the bags? {a} × {b} = {x}.', { a: 3, b: 4, x: 12 }), round: r },
        { say: t('Then some go away: {x} − {c} = {n}.', { x: 12, c: 2, n: 10 }), round: r, solved: true },
        yourTurn(mine, t('Your turn! First the rows, and then the ones on top.')),
      ];
    }
  }
}

// ---- Counting into the bowl ----

/** The two numbers on the other side of the scale. */
const scale = (round: NumbersRound) => numbersIn(round.leftSumLabel ?? '');

function bowlMistake(round: NumbersRound, n: number): Tip {
  const under = checkCount(round, n) === 'under';
  if (round.mode === 'make10') return { say: under ? t('That makes {n}. It is not 10 yet.', { n }) : t('That makes {n}, which is more than 10.', { n }) };
  if (round.mode === 'balance') {
    const [a, b] = scale(round);
    return {
      say: under
        ? t('The bowl has {n}. {a} + {b} is more than that, so add some.', { n, a, b })
        : t('The bowl has {n}. {a} + {b} is less than that, so take some out.', { n, a, b }),
    };
  }
  return { say: under ? t('That is {n}, so it needs more. Count again as you add.', { n }) : t('That is {n}, so there are too many. Take some out.', { n }) };
}

function bowlHint(round: NumbersRound, step: number): Tip {
  const { target, starting } = round;
  const more = target - starting;
  if (round.mode === 'make10') {
    if (step === 1) return { say: t('You have {n} already. Count on from there.', { n: starting }) };
    if (step === 2) return { say: t('Tap + and count out loud, until you say 10.') };
    return { say: t('{n} and {m} make 10. Add {m}, then tap the check mark.', { n: starting, m: more }) };
  }
  if (round.mode === 'balance') {
    const [a, b] = scale(round);
    if (step === 1) return { say: t('First work out {a} + {b}. The bowl needs to be worth the same.', { a, b }) };
    if (step === 2) return { say: t('The bowl starts with {n}. Count on until you get to what {a} + {b} makes.', { n: starting, a, b }) };
    return { say: t('{a} + {b} makes {sum}. Fill the bowl to {sum}, then tap the check mark.', { a, b, sum: target }) };
  }
  if (step === 1) return { say: t('Look at the dots. Each one wants a treat.') };
  if (step === 2) return { say: t('Tap + and count out loud. Stop when you say {n}.', { n: target }) };
  return { say: t('Make it {n}, then tap the check mark.', { n: target }) };
}

function bowlReason(round: NumbersRound): Tip {
  const { target, starting } = round;
  const more = target - starting;
  if (round.mode === 'make10') return { say: t('Yes! {n} and {m} make 10.', { n: starting, m: more }) };
  if (round.mode === 'balance') {
    const [a, b] = scale(round);
    return { say: t('Yes! {a} + {b} and {n} + {m} both make {sum}.', { a, b, n: starting, m: more, sum: target }) };
  }
  return { say: t('Yes! You counted {n}.', { n: target }) };
}

// ---- Questions with answers to pick ----

/** What the picture or the question is about, for questions on one number. */
const shownNumber = (quiz: Quiz): number =>
  quiz.picture?.kind === 'blocks' ? quiz.picture.value : quiz.picture?.kind === 'places' ? quiz.picture.values[0] : 0;

/** "Take the ten first": through 10, when the sum crosses it. */
function throughTen(a: number, b: number, op: string): { to: number; rest: number } | null {
  if (op === '+') {
    const big = Math.max(a, b);
    return a + b > 10 && big < 10 ? { to: 10 - big, rest: a + b - 10 } : null;
  }
  return a > 10 && a - b < 10 ? { to: a - 10, rest: b - (a - 10) } : null;
}

const STORY_FIRST = {
  'times-minus': 'First find how many there are in all the bags.',
  'times-plus': 'First find how many there are in the rows.',
  'share-plus': 'First find how many each child gets when they share.',
  'minus-plus': 'First find how many birds are left after some fly away.',
} as const satisfies Record<string, TextKey>;

/** The two steps of a story, worked out. */
function storySteps(quiz: Quiz): { first: string; x: number; second: string } {
  const [a, b, c] = quiz.parts!;
  switch (quiz.key) {
    case 'times-minus':
      return { first: `${a} × ${b}`, x: a * b, second: `${a * b} − ${c}` };
    case 'times-plus':
      return { first: `${a} × ${b}`, x: a * b, second: `${a * b} + ${c}` };
    case 'share-plus':
      return { first: `${a * b} ÷ ${a}`, x: b, second: `${b} + ${c}` };
    default:
      return { first: `${a} − ${b}`, x: a - b, second: `${a - b} + ${c}` };
  }
}

function quizMistake(round: NumbersRound, choice: string): Tip {
  const quiz = round.quiz!;
  const n = Number(choice);
  const right = Number(quiz.answer);
  const { key } = quiz;
  switch (round.tier) {
    case 3:
      return {
        say: key === 'most' ? t('That group has {n}. Is there one with more?', { n }) : t('That group has {n}. Is there one with fewer?', { n }),
      };
    case 5: {
      const [a, b] = numbersIn(quiz.question);
      const plus = key.includes('+');
      if (n === (plus ? Math.abs(a - b) : a + b)) return { say: plus ? t('That is taking away. The + sign means put them together.') : t('That is adding. The − sign means take away.'), show: true };
      return { say: plus ? t('Not quite. Count all the dots.') : t('Not quite. Count the dots that are not crossed out.'), show: true };
    }
    case 7:
    case 9:
      return placeMistake(round, n);
    case 8:
    case 10: {
      const [a, b] = numbersIn(quiz.question);
      const plus = quiz.question.includes('+');
      if (plus && [10, 100].includes(right - n) && key.endsWith('carry')) return { say: t('Something is missing. When a place makes 10 or more, one goes to the next place.'), show: true };
      if (plus && [10, 100].includes(n - right)) return { say: t('That is a little too much. Add one place at a time again.'), show: true };
      if (!plus && key.endsWith('borrow') && PLACES.every((p) => digit(n, p) === Math.abs(digit(a, p) - digit(b, p)))) {
        return { say: t('You cannot turn the digits around. When the top one is too small, open a ten.'), show: true };
      }
      return { say: plus ? t('Not quite. Start at the ones, and add one place at a time.') : t('Not quite. Start at the ones, and take away one place at a time.'), show: true };
    }
    case 11: {
      const [a, b] = numbersIn(quiz.question);
      if (n === a + b) return { say: t('That is {a} + {b}. Times means {a} rows, with {b} in each.', { a, b }) };
      if (n === right - b) return { say: t('Close! You are one row short.') };
      if (n === right + b) return { say: t('Close! That is one row too many.') };
      return { say: t('Not quite. Count by {n}s, one row at a time.', { n: b }) };
    }
    case 12: {
      const [total, by] = numbersIn(quiz.question);
      if (n === by) return { say: t('{n} is how many groups there are. How many go in each one?', { n }), show: false };
      return { say: t('{n} in each of {by} groups would be {all}, not {total}.', { n, by, all: n * by, total }), show: false };
    }
    case 13:
      if (key === 'shaded') {
        return choice.split('/')[1] === quiz.answer.split('/')[1]
          ? { say: t('The bottom number is right. For the top, count only the shaded parts.') }
          : { say: t('The bottom number is for all the parts, shaded or not. Count them again.') };
      }
      if (key === 'biggest') return { say: t('Big numbers do not always make a big fraction. Look at how full each bar is.'), show: true };
      if (key === 'equal') return { say: t('Those two bars would not be filled the same. Look at the bars.'), show: true };
      return { say: t('{f} is {d} as a decimal. We need {want}.', { f: choice, d: Number(fractionValue(choice).toFixed(2)), want: quiz.question }), show: false };
    default: {
      const { x } = storySteps(quiz);
      return n === x
        ? { say: t('That is the first step. Something else happens in the story.') }
        : { say: t('Not quite. What happens first? Work that out, and then the next part.') };
    }
  }
}

/** Tens and ones, and hundreds too. */
function placeMistake(round: NumbersRound, n: number): Tip {
  const quiz = round.quiz!;
  const { key } = quiz;
  const big = round.tier === 9;
  const from = shownNumber(quiz);
  // The columns hold the answer itself here, so they wait for the last hint.
  const hide = key === 'h-parts' ? { show: false } : {};
  if (key.endsWith('compare')) {
    const more = quiz.answer === String(Math.max(...quiz.choices.map(Number)));
    return big
      ? { say: more ? t('Is there one with more hundreds? If they are the same, look at the tens.') : t('Is there one with fewer hundreds? If they are the same, look at the tens.') }
      : { say: more ? t('Is there one with more tens? If they are the same, look at the ones.') : t('Is there one with fewer tens? If they are the same, look at the ones.') };
  }
  if (key.endsWith('more') || key.endsWith('less')) {
    const more = key.endsWith('more');
    if (n < from === more) return { say: more ? t('That went down. More means the number goes up.') : t('That went up. Less means the number goes down.') };
    return { say: t('That changed the wrong digit. Which one is it about: hundreds, tens, or ones?'), show: true };
  }
  const answer = Number(quiz.answer);
  if (n >= 1000) return { say: t('That is too long. Each place holds one digit: hundreds, tens, ones.'), ...hide };
  if (big && n < 100) return { say: t('That lost a place. An empty place still needs a 0.'), ...hide };
  if (!big && n < 20 && n === digit(answer, 10) + digit(answer, 1)) return { say: t('A ten counts as 10, not as 1. Count the tens by tens.'), show: true };
  if (!big && n === digit(answer, 1) * 10 + digit(answer, 10)) return { say: t('That mixes up the tens and the ones. The tens go first.'), show: true };
  return { say: big ? t('Not quite. Hundreds go first, then tens, then ones.') : t('Not quite. Count the tens first, and then the ones.'), ...hide };
}

function placeHint(round: NumbersRound, step: number): Tip {
  const quiz = round.quiz!;
  const { key, answer } = quiz;
  const big = round.tier === 9;
  const n = shownNumber(quiz);
  if (key.endsWith('compare')) {
    const most = answer === String(Math.max(...quiz.choices.map(Number)));
    if (step === 1) return { say: big ? t('Look at the hundreds first. They are on the left.') : t('Look at the tens first. They are on the left.') };
    if (step === 2) {
      return {
        say: big
          ? most ? t('The one with the most hundreds wins. If two are the same, the tens decide.') : t('The one with the fewest hundreds wins. If two are the same, the tens decide.')
          : most ? t('The one with the most tens wins. If two are the same, the ones decide.') : t('The one with the fewest tens wins. If two are the same, the ones decide.'),
      };
    }
    return { say: most ? t('{n} is the biggest. Tap it!', { n: answer }) : t('{n} is the smallest. Tap it!', { n: answer }) };
  }
  if (key.endsWith('more') || key.endsWith('less')) {
    const more = key.endsWith('more');
    const hundred = Math.abs(Number(answer) - n) === 100;
    if (step === 1) return { say: hundred ? t('100 is one hundred. Find the hundreds digit.') : t('10 is one ten. Find the tens digit.'), show: true };
    if (step === 2) {
      // 395 and 10 more, or 205 and 10 less: the hundreds change too.
      const spills = !hundred && digit(n, 10) === (more ? 9 : 0);
      if (spills) return { say: more ? t('There are 9 tens. One more makes 10 tens, and that is a new hundred.') : t('There are no tens to take, so open a hundred. That gives 10 tens.'), show: true };
      if (hundred) return { say: more ? t('The hundreds go up by one. Everything else stays the same.') : t('The hundreds go down by one. Everything else stays the same.'), show: true };
      return { say: more ? t('The tens go up by one. Everything else stays the same.') : t('The tens go down by one. Everything else stays the same.'), show: true };
    }
    return { say: t('The answer is {n}. Tap it!', { n: answer }), show: true };
  }
  const shown = quiz.picture?.kind === 'blocks' && !quiz.picture.asHelp;
  const show = key === 'h-parts' ? step === LAST_HINT : undefined;
  if (step === 1) {
    if (shown) return { say: big ? t('Start with the big squares. Each one is 100.') : t('Start with the rods. Each one is 10.') };
    return { say: big ? t('The number has three places: hundreds, tens, ones.') : t('The number has two places. Tens on the left, ones on the right.'), show };
  }
  if (step === 2) {
    if (shown) return { say: big ? t('Count the squares by hundreds, the rods by tens, and the small cubes one by one.') : t('Count the rods by tens, 10, 20, and so on. Then count on with the cubes.') };
    return { say: big ? t('Write one digit for each place. If there are none, write 0.') : t('Count the rods by tens, 10, 20, and so on. Then count on with the cubes.'), show };
  }
  const v = Number(answer);
  return { say: t('{parts} is {n}. Tap it!', { parts: addInParts(v, 0), n: v }), show };
}

function quizHint(round: NumbersRound, step: number): Tip {
  const quiz = round.quiz!;
  const { key, answer } = quiz;
  const last = step >= LAST_HINT;
  const tapIt = (show?: boolean): Tip => ({ say: t('The answer is {n}. Tap it!', { n: answer }), show });
  switch (round.tier) {
    case 3: {
      const most = key === 'most';
      if (step === 1) return { say: most ? t('Count each group. The most means the biggest number.') : t('Count each group. The fewest means the smallest number.') };
      if (step === 2) return { say: most ? t('Put a finger on one in every group, again and again. Which group lasts longest?') : t('Put a finger on one in every group, again and again. Which group runs out first?') };
      return { say: most ? t('The group of {n} has the most. Tap it!', { n: answer }) : t('The group of {n} has the fewest. Tap it!', { n: answer }) };
    }
    case 5: {
      const [a, b] = numbersIn(quiz.question);
      const plus = key.includes('+');
      if (step === 1) return { say: plus ? t('Start with the bigger number, {n}. Then count on.', { n: Math.max(a, b) }) : t('Start at {a}, and count back {b}.', { a, b }) };
      if (last) return { say: plus ? t('{a} + {b} is {n}. Tap it!', { a, b, n: answer }) : t('{a} − {b} is {n}. Tap it!', { a, b, n: answer }) };
      const ten = throughTen(a, b, plus ? '+' : '-');
      if (!ten) return { say: plus ? t('Count all the dots, starting from {n}.', { n: Math.max(a, b) }) : t('Count the dots that are not crossed out.') };
      return plus
        ? { say: t('Go to 10 first. That takes {m}. Then add the {rest} that are left.', { m: ten.to, rest: ten.rest }) }
        : { say: t('Go down to 10 first. That takes {m}. Then take away {rest} more.', { m: ten.to, rest: ten.rest }) };
    }
    case 7:
    case 9:
      return placeHint(round, step);
    case 8:
    case 10: {
      const [a, b] = numbersIn(quiz.question);
      const plus = quiz.question.includes('+');
      if (step === 1) return { say: plus ? t('Put them in columns. Start with the ones, on the right.') : t('Put them in columns, with the bigger number on top. Start with the ones.'), show: true };
      if (last) return tapIt(true);
      // The first place that needs care, or else just the ones.
      const place = [1, 10, 100].find((p) => (plus ? digit(a, p) + digit(b, p) > 9 : digit(a, p) < digit(b, p))) ?? 0;
      const x = digit(a, place || 1);
      const y = digit(b, place || 1);
      if (!place) return { say: plus ? t('Ones: {x} + {y}. Then do the same with each place to the left.', { x, y }) : t('Ones: {x} − {y}. Then do the same with each place to the left.', { x, y }) };
      if (plus) return { say: t('{x} + {y} is {z}. Write the {o}, and take the 1 to the next place.', { x, y, z: x + y, o: (x + y) % 10 }) };
      return { say: t('{x} is too small to take away {y}. Borrow one from the next place: {z} − {y}.', { x, y, z: x + 10 }) };
    }
    case 11: {
      const [a, b] = numbersIn(quiz.question);
      if (step === 1) return { say: t('There are {a} rows. Count by {b}s, once for each row.', { a, b }) };
      if (step === 2 && a === 2) return { say: t('One row is {b}. Two rows are double that.', { b }) };
      if (step === 2) return { say: t('{less} rows of {b} make {x}. Now add one more row.', { less: a - 1, b, x: (a - 1) * b }) };
      return { say: t('{a} × {b} is {n}. Tap it!', { a, b, n: answer }) };
    }
    case 12: {
      const [total, by] = numbersIn(quiz.question);
      if (step === 1) return { say: t('Share {total} fairly between {by} groups. How many does each one get?', { total, by }), show: false };
      if (step === 2) return { say: t('Turn it around: {by} times what makes {total}? Each row is one group.', { by, total }) };
      return { say: t('{by} × {n} is {total}. Tap {n}!', { by, n: answer, total }) };
    }
    case 13:
      return fractionHint(quiz, step);
    default: {
      const { first, x, second } = storySteps(quiz);
      if (step === 1) return { say: t(STORY_FIRST[key as keyof typeof STORY_FIRST]) };
      if (step === 2) return { say: t('First step: {first} = {x}. Now, what happens next?', { first, x }) };
      return { say: t('Second step: {second} = {n}. Tap it!', { second, n: answer }) };
    }
  }
}

function fractionHint(quiz: Quiz, step: number): Tip {
  const { answer } = quiz;
  const last = step >= LAST_HINT;
  switch (quiz.key) {
    case 'shaded':
      if (step === 1) return { say: t('Count all the parts. That is the bottom number.'), show: false };
      if (!last) return { say: t('Now count only the shaded parts. That is the top number.'), show: false };
      return { say: t('The shaded part is {n}. Tap it!', { n: answer }) };
    case 'biggest':
      if (step === 1) return { say: t('The bottom number says how small the parts are. More parts means smaller ones.') };
      if (!last) return { say: t('Look at the bars. Which one is the most full?') };
      return { say: t('{n} is the biggest. Tap it!', { n: answer }) };
    case 'equal':
      if (step === 1) return { say: t('If you cut every part again, there are more parts, but it is just as much.') };
      if (!last) return { say: t('Times the top and the bottom by the same number. The bar should be just as full.') };
      return { say: t('{f} and {n} are worth the same. Tap it!', { f: quiz.question, n: answer }) };
    default: {
      if (step === 1) return { say: t('One digit after the point means tenths. Two digits mean hundredths.') };
      if (last) return { say: t('{f} and {n} are worth the same. Tap it!', { f: quiz.question, n: answer }) };
      const digits = quiz.question.split('.')[1];
      return digits === '1'
        ? { say: t('That is just one tenth. How do you write it as a fraction?'), show: false }
        : { say: t('{f} is {n} out of {all}. Find the biggest number that goes into both.', { f: quiz.question, n: Number(digits), all: 10 ** digits.length }), show: false };
    }
  }
}

function quizReason(round: NumbersRound): Tip {
  const quiz = round.quiz!;
  const { key, answer } = quiz;
  const v = Number(answer);
  switch (round.tier) {
    case 3: {
      const [a, b] = quiz.choices.filter((c) => c !== answer);
      return { say: key === 'most' ? t('Yes! {n} is more than {a} and {b}.', { n: answer, a, b }) : t('Yes! {n} is fewer than {a} and {b}.', { n: answer, a, b }) };
    }
    case 5: {
      const [a, b] = numbersIn(quiz.question);
      const plus = key.includes('+');
      const ten = throughTen(a, b, plus ? '+' : '-');
      if (!ten) return { say: plus ? t('Yes! {a} and {b} make {n}.', { a, b, n: answer }) : t('Yes! Take {b} away from {a}, and {n} are left.', { a, b, n: answer }) };
      return plus
        ? { say: t('Yes! {big} and {m} make 10, and {rest} more is {n}.', { big: Math.max(a, b), m: ten.to, rest: ten.rest, n: answer }) }
        : { say: t('Yes! {a} take away {m} is 10, and {rest} less is {n}.', { a, m: ten.to, rest: ten.rest, n: answer }) };
    }
    case 7:
    case 9: {
      const big = round.tier === 9;
      if (key.endsWith('compare')) {
        const most = v === Math.max(...quiz.choices.map(Number));
        if (big) return { say: most ? t('Yes! {n} is the biggest. Hundreds count first, then tens, then ones.', { n: v }) : t('Yes! {n} is the smallest. Hundreds count first, then tens, then ones.', { n: v }) };
        return { say: most ? t('Yes! {n} is the biggest. Tens count first, then ones.', { n: v }) : t('Yes! {n} is the smallest. Tens count first, then ones.', { n: v }) };
      }
      if (key.endsWith('more') || key.endsWith('less')) {
        const from = shownNumber(quiz);
        const by = Math.abs(v - from);
        return { say: v > from ? t('Yes! {a} and {b} more is {n}.', { a: from, b: by, n: v }) : t('Yes! {a} take away {b} is {n}.', { a: from, b: by, n: v }) };
      }
      return { say: t('Yes! {parts} is {n}.', { parts: addInParts(v, 0), n: v }) };
    }
    case 8:
    case 10: {
      const [a, b] = numbersIn(quiz.question);
      return quiz.question.includes('+')
        ? { say: t('Yes! Place by place: {parts} makes {n}.', { parts: addInParts(a, b), n: answer }) }
        : { say: t('Yes! Take it away in parts: {parts}.', { parts: takeInParts(a, b) }) };
    }
    case 11: {
      const [a, b] = numbersIn(quiz.question);
      return { say: t('Yes! {a} rows of {b} make {n}.', { a, b, n: answer }) };
    }
    case 12: {
      const [total, by] = numbersIn(quiz.question);
      return { say: t('Yes! {by} × {n} is {total}, so each group gets {n}.', { by, n: answer, total }) };
    }
    case 13: {
      const [n, d] = answer.split('/');
      if (key === 'shaded') return { say: t('Yes! {n} of the {d} parts are shaded: {f}.', { n, d, f: answer }) };
      if (key === 'biggest') return { say: t('Yes! The bar for {n} is the most full.', { n: answer }) };
      return { say: t('Yes! {f} and {n} are just as much.', { f: quiz.question, n: answer }) };
    }
    default: {
      const { first, x, second } = storySteps(quiz);
      return { say: t('Yes! {first} = {x}, and then {second} = {n}.', { first, x, second, n: answer }) };
    }
  }
}

export const numbersTeacher: Teacher<NumbersRound> = {
  lesson,
  lessonFor: (tier) => (tier === 2 ? 1 : tier),
  isRight: (round, choice) => (round.quiz ? choice === round.quiz.answer : checkCount(round, Number(choice)) === 'match'),
  mistake: (round, choice) => (round.quiz ? quizMistake(round, choice) : bowlMistake(round, Number(choice))),
  hint: (round, step) => (round.quiz ? quizHint(round, step) : bowlHint(round, step)),
  reason: (round) => (round.quiz ? quizReason(round) : bowlReason(round)),
};
