import { t, tx } from '../../shared/i18n';

/** Pick-the-answer questions. Counting, making 10 and balancing use the bowl instead (engine.ts). */
export interface Quiz {
  /** What to work out, large on the card. Empty when the prompt says it all. */
  question: string;
  prompt: string;
  /** How the prompt is read aloud, where symbols would not read well. */
  spoken: string;
  /** Numbers, or fractions written like 3/4. */
  choices: string[];
  answer: string;
  key: string;
  picture?:
    | { kind: 'sum'; a: number; b: number; op: '+' | '-' }
    /** Rows of dots. As help, they only show after a stumble. */
    | { kind: 'rows'; rows: number; cols: number; asHelp?: boolean }
    | { kind: 'fraction'; value: string }
    /** Tens as rods and ones as cubes. As help, it only shows after a stumble. */
    | { kind: 'blocks'; value: number; asHelp: boolean }
    /** Help only: the digits under hundreds, tens and ones. Two numbers are set out to add or take away. */
    | { kind: 'places'; values: number[]; op?: '+' | '-' };
  /** The numbers in a story, in the order they are used. */
  parts?: number[];
  /** The choices are groups of things to compare. */
  groups?: boolean;
}

type Rng = () => number;
const between = (min: number, max: number, rng: Rng) => min + Math.floor(rng() * (max - min + 1));
const pick = <T>(arr: readonly T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];

function shuffle<T>(arr: readonly T[], rng: Rng): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The answer and three different wrong numbers: the likely slips first, then near misses. */
function numberChoices(answer: number, slips: number[], rng: Rng): string[] {
  const out = [answer];
  for (const n of [...slips, answer + 1, answer - 1, answer + 2, answer + 3]) {
    if (out.length < 4 && n >= 0 && !out.includes(n)) out.push(n);
  }
  return shuffle(out, rng).map(String);
}

export function fractionValue(text: string): number {
  const [n, d = '1'] = text.split('/');
  return Number(n) / Number(d);
}

/** Like numberChoices, but no two choices may be worth the same (2/4 beside 1/2 would be unfair). */
function fractionChoices(answer: string, wrong: string[], rng: Rng): string[] {
  const out = [answer];
  for (const f of [...wrong, '1/2', '1/3', '3/4', '2/5', '5/6']) {
    if (out.length < 4 && !out.some((o) => Math.abs(fractionValue(o) - fractionValue(f)) < 1e-9)) out.push(f);
  }
  return shuffle(out, rng);
}

export function compareQuiz(rng: Rng): Quiz {
  const most = rng() < 0.5;
  const counts = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 3);
  const prompt = most ? t('Which group has the most?') : t('Which group has the fewest?');
  return {
    question: '',
    prompt,
    spoken: prompt,
    choices: counts.map(String),
    answer: String(most ? Math.max(...counts) : Math.min(...counts)),
    key: most ? 'most' : 'fewest',
    groups: true,
  };
}

function sumQuiz(a: number, b: number, op: '+' | '-', key: string, slips: number[], rng: Rng): Quiz {
  return {
    question: `${a} ${op === '+' ? '+' : '−'} ${b}`,
    prompt: op === '+' ? t('Add them up') : t('Take away'),
    spoken: op === '+' ? t('What is {a} plus {b}?', { a, b }) : t('What is {a} minus {b}?', { a, b }),
    choices: numberChoices(op === '+' ? a + b : a - b, slips, rng),
    answer: String(op === '+' ? a + b : a - b),
    key,
  };
}

export function within20Quiz(rng: Rng): Quiz {
  const op = rng() < 0.5 ? '+' : '-';
  const b = between(2, 9, rng);
  const a = op === '+' ? between(2, Math.min(11, 20 - b), rng) : between(b + 1, 20, rng);
  const quiz = sumQuiz(a, b, op, `${a}${op}${b}`, [], rng);
  return { ...quiz, picture: { kind: 'sum', a, b, op } };
}

/** What the two digits of a number mean, before adding with them. */
export function tensOnesQuiz(rng: Rng): Quiz {
  const kind = pick(['blocks', 'parts', 'compare', 'ten-more', 'ten-less'] as const, rng);
  const ask = (question: string, prompt: string, spoken: string, answer: number, slips: number[], value?: number): Quiz => ({
    question,
    prompt,
    spoken,
    choices: numberChoices(answer, slips, rng),
    answer: String(answer),
    key: kind,
    ...(value !== undefined && { picture: { kind: 'blocks', value, asHelp: kind !== 'blocks' } }),
  });

  if (kind === 'ten-more' || kind === 'ten-less') {
    const more = kind === 'ten-more';
    const n = more ? between(11, 89, rng) : between(21, 99, rng);
    const prompt = more ? t('What is 10 more than {n}?', { n }) : t('What is 10 less than {n}?', { n });
    // The usual slips: changing the ones instead, or going the wrong way.
    return ask('', prompt, prompt, more ? n + 10 : n - 10, more ? [n + 1, n - 10, n + 11] : [n - 1, n + 10, n - 11], n);
  }

  // Two different digits, so swapping them makes another number.
  const [a, b] = shuffle([2, 3, 4, 5, 6, 7, 8, 9], rng);
  if (kind === 'compare') {
    const [high, low] = [Math.max(a, b), Math.min(a, b)];
    const biggest = rng() < 0.5;
    const prompt = biggest ? t('Which number is the biggest?') : t('Which number is the smallest?');
    const choices = [high * 10 + low, low * 10 + high, low * 10 + low - 1, high * 10 + low - 1];
    return {
      question: '',
      prompt,
      spoken: prompt,
      choices: shuffle(choices, rng).map(String),
      answer: String(biggest ? Math.max(...choices) : Math.min(...choices)),
      key: kind,
    };
  }

  // Half the pictures are 12 to 19: one ten and some more.
  const tens = kind === 'blocks' && rng() < 0.5 ? 1 : a;
  const n = tens * 10 + b;
  const slips = [b * 10 + tens, tens + b, n + 10];
  if (kind === 'blocks') {
    const prompt = t('How many cubes are there?');
    return ask('', prompt, prompt, n, slips, n);
  }
  const prompt = t('Which number is this?');
  return rng() < 0.5
    ? ask(`${tens * 10} + ${b}`, prompt, t('What is {a} plus {b}?', { a: tens * 10, b }), n, slips, n)
    : ask('', t('Which number is {a} tens and {b} ones?', { a: tens, b }), t('Which number is {a} tens and {b} ones?', { a: tens, b }), n, slips, n);
}

/** Hundreds, tens and ones, before adding with them. A zero in the middle is the hard part, so it comes up often. */
export function hundredsQuiz(rng: Rng): Quiz {
  const kind = pick(['h-blocks', 'h-parts', 'h-compare', 'h-more', 'h-less'] as const, rng);
  const ask = (question: string, prompt: string, spoken: string, answer: number, slips: number[], picture: Quiz['picture']): Quiz => ({
    question,
    prompt,
    spoken,
    choices: numberChoices(answer, slips, rng),
    answer: String(answer),
    key: kind,
    picture,
  });

  if (kind === 'h-more' || kind === 'h-less') {
    const more = kind === 'h-more';
    const step = pick([10, 100], rng);
    const n = more ? between(110, 890, rng) : between(210, 990, rng);
    const prompt =
      step === 10
        ? more ? t('What is 10 more than {n}?', { n }) : t('What is 10 less than {n}?', { n })
        : more ? t('What is 100 more than {n}?', { n }) : t('What is 100 less than {n}?', { n });
    const way = more ? 1 : -1;
    // The usual slips: changing the wrong digit, or going the wrong way.
    return ask('', prompt, prompt, n + way * step, [n + way * (step === 10 ? 100 : 10), n - way * step, n + way], {
      kind: 'places',
      values: [n],
    });
  }

  // Three different digits, so swapping any two makes another number.
  const [a, b, c] = shuffle([2, 3, 4, 5, 6, 7, 8, 9], rng);
  if (kind === 'h-compare') {
    const biggest = rng() < 0.5;
    const prompt = biggest ? t('Which number is the biggest?') : t('Which number is the smallest?');
    const all = [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]].map(([h, te, o]) => h * 100 + te * 10 + o);
    const choices = shuffle(all, rng).slice(0, 4);
    return {
      question: '',
      prompt,
      spoken: prompt,
      choices: choices.map(String),
      answer: String(biggest ? Math.max(...choices) : Math.min(...choices)),
      key: kind,
    };
  }

  const zero = pick(['tens', 'ones', '', ''] as const, rng);
  // Few enough hundreds to fit across a phone.
  const hundreds = kind === 'h-blocks' ? between(1, 3, rng) : a;
  const tens = zero === 'tens' ? 0 : b;
  const ones = zero === 'ones' ? 0 : c;
  const n = hundreds * 100 + tens * 10 + ones;
  const slips = [
    // Leaving out the zero, or writing the hundreds in full, as 4037 for 437.
    zero ? hundreds * 10 + tens + ones : hundreds * 1000 + tens * 10 + ones,
    hundreds * 100 + ones * 10 + tens,
    tens * 100 + hundreds * 10 + ones,
    n + 100,
  ].filter((s) => s > 9);
  if (kind === 'h-blocks') {
    const prompt = t('How many cubes are there?');
    return ask('', prompt, prompt, n, slips, { kind: 'blocks', value: n, asHelp: false });
  }
  const places: Quiz['picture'] = { kind: 'places', values: [n] };
  if (rng() < 0.5) {
    const prompt = t('Which number is {a} hundreds, {b} tens, and {c} ones?', { a: hundreds, b: tens, c: ones });
    return ask('', prompt, prompt, n, slips, places);
  }
  const parts = [hundreds * 100, tens * 10, ones].filter(Boolean);
  const spoken =
    parts.length === 3
      ? t('What is {a} plus {b} plus {c}?', { a: parts[0], b: parts[1], c: parts[2] })
      : t('What is {a} plus {b}?', { a: parts[0], b: parts[1] });
  return ask(parts.join(' + '), t('Which number is this?'), spoken, n, slips, places);
}

/** Works on each digit by itself, as a child does who forgets to carry or borrow. */
const digitByDigit = (a: number, b: number, f: (x: number, y: number) => number): number =>
  [100, 10, 1].reduce((sum, p) => sum + f(Math.floor(a / p) % 10, Math.floor(b / p) % 10) * p, 0);

export function threeDigitQuiz(rng: Rng): Quiz {
  const kind = pick(['h-add', 'h-carry', 'h-subtract', 'h-borrow'] as const, rng);
  const op = kind === 'h-add' || kind === 'h-carry' ? '+' : '-';
  for (;;) {
    const a = between(112, 899, rng);
    const b = between(12, 699, rng);
    const right = op === '+' ? a + b : a - b;
    if (right < 20 || right > 999) continue;
    const slip = op === '+' ? digitByDigit(a, b, (x, y) => (x + y) % 10) : digitByDigit(a, b, (x, y) => Math.abs(x - y));
    // Carrying or borrowing changes the answer exactly when the digits cannot be worked out one by one.
    if ((slip !== right) !== (kind === 'h-carry' || kind === 'h-borrow')) continue;
    const quiz = sumQuiz(a, b, op, kind, [slip, ...shuffle([right + 10, right - 10, right + 100, right - 100], rng).filter((n) => n > 0)], rng);
    return { ...quiz, picture: { kind: 'places', values: [a, b], op } };
  }
}

export function twoDigitQuiz(rng: Rng): Quiz {
  const kind = pick(['add', 'carry', 'subtract', 'borrow'] as const, rng);
  const tens = () => between(1, 4, rng);
  if (kind === 'add' || kind === 'carry') {
    const u1 = kind === 'add' ? between(0, 8, rng) : between(2, 9, rng);
    const u2 = kind === 'add' ? between(1, 9 - u1, rng) : between(10 - u1, 9, rng);
    const a = tens() * 10 + u1;
    const b = tens() * 10 + u2;
    // The usual slip is forgetting the ten that was carried, or adding one that was not.
    return { ...sumQuiz(a, b, '+', kind, [kind === 'carry' ? a + b - 10 : a + b + 10, a + b + 1, a + b - 1], rng), picture: { kind: 'places', values: [a, b], op: '+' } };
  }
  const t2 = tens();
  const t1 = t2 + between(1, 4, rng);
  const u1 = kind === 'subtract' ? between(1, 9, rng) : between(0, 8, rng);
  const u2 = kind === 'subtract' ? between(0, u1, rng) : between(u1 + 1, 9, rng);
  const a = t1 * 10 + u1;
  const b = t2 * 10 + u2;
  // Taking the smaller digit from the larger, whichever way up they are.
  const flipped = (t1 - t2) * 10 + Math.abs(u1 - u2);
  return { ...sumQuiz(a, b, '-', kind, [flipped, a - b + 10, a - b - 10, a - b + 1], rng), picture: { kind: 'places', values: [a, b], op: '-' } };
}

export function timesQuiz(rng: Rng): Quiz {
  const rows = between(2, 10, rng);
  const cols = between(2, 10, rng);
  const answer = rows * cols;
  return {
    question: `${rows} × ${cols}`,
    prompt: t('{rows} rows of {cols}', { rows, cols }),
    spoken: t('What is {a} times {b}?', { a: rows, b: cols }),
    choices: numberChoices(answer, shuffle([answer + cols, answer - cols, answer + rows, rows + cols], rng), rng),
    answer: String(answer),
    key: `${rows}x${cols}`,
    picture: { kind: 'rows', rows, cols },
  };
}

export function divideQuiz(rng: Rng): Quiz {
  const by = between(2, 10, rng);
  const answer = between(2, 10, rng);
  const total = by * answer;
  return {
    question: `${total} ÷ ${by}`,
    prompt: t('Share {total} into {n} equal groups', { total, n: by }),
    spoken: t('What is {a} divided by {b}?', { a: total, b: by }),
    // The usual slips: a neighbouring fact, or giving back the number of groups.
    choices: numberChoices(answer, shuffle([answer + 1, answer - 1, by, answer + 2], rng), rng),
    answer: String(answer),
    key: `${total}d${by}`,
    // A row for each group. It shows the answer, so only as help.
    picture: { kind: 'rows', rows: by, cols: answer, asHelp: true },
  };
}

const DECIMALS: readonly [string, string][] = [
  ['0.5', '1/2'],
  ['0.25', '1/4'],
  ['0.75', '3/4'],
  ['0.1', '1/10'],
  ['0.2', '1/5'],
  ['0.4', '2/5'],
];

export function fractionQuiz(rng: Rng): Quiz {
  const kind = pick(['shaded', 'biggest', 'equal', 'decimal'] as const, rng);

  if (kind === 'shaded') {
    const d = pick([2, 3, 4, 5, 6, 8], rng);
    const n = between(1, d - 1, rng);
    const answer = `${n}/${d}`;
    const prompt = t('How much is shaded?');
    return {
      question: '',
      prompt,
      spoken: prompt,
      // The usual slips: counting the empty parts, or shaded against empty.
      choices: fractionChoices(answer, [`${d - n}/${d}`, `${n}/${d + 1}`, ...(d - n > n ? [`${n}/${d - n}`] : [])], rng),
      answer,
      key: kind,
      picture: { kind: 'fraction', value: answer },
    };
  }

  if (kind === 'biggest') {
    const all = [2, 3, 4, 5, 6, 8].flatMap((d) => Array.from({ length: d - 1 }, (_, i) => `${i + 1}/${d}`));
    const [first, ...rest] = shuffle(all, rng);
    const choices = fractionChoices(first, rest, rng);
    const prompt = t('Which is the biggest?');
    return {
      question: '',
      prompt,
      spoken: prompt,
      choices,
      answer: choices.reduce((a, b) => (fractionValue(b) > fractionValue(a) ? b : a)),
      key: kind,
    };
  }

  if (kind === 'equal') {
    const [n, d] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as const, rng);
    const m = between(2, 4, rng);
    const answer = `${n * m}/${d * m}`;
    const wrong = [`${n * m + 1}/${d * m}`, `${n}/${d * m}`, `${n + m}/${d + m}`];
    return {
      question: `${n}/${d}`,
      prompt: t('Which is worth the same?'),
      spoken: t('Which one is worth the same?'),
      choices: fractionChoices(answer, wrong.filter((f) => fractionValue(f) < 1), rng),
      answer,
      key: kind,
    };
  }

  const [decimal, answer] = pick(DECIMALS, rng);
  return {
    question: decimal,
    prompt: t('Which is worth the same?'),
    spoken: t('Which fraction is worth the same as {n}?', { n: decimal }),
    choices: fractionChoices(answer, shuffle(DECIMALS.map(([, f]) => f), rng), rng),
    answer,
    key: kind,
  };
}

export function storyQuiz(rng: Rng): Quiz {
  const kind = pick(['times-minus', 'times-plus', 'share-plus', 'minus-plus'] as const, rng);
  const a = between(3, 8, rng);
  const b = between(3, 9, rng);
  // Below the smallest total, so something is always left.
  const c = between(2, 8, rng);
  let prompt: string;
  let answer: number;
  let slips: number[];
  let parts = [a, b, c];
  if (kind === 'times-minus') {
    const thing = tx(pick(['apples', 'plums', 'shells'], rng));
    prompt = t('There are {a} bags with {b} {thing} in each. {c} {thing} are given away. How many {thing} are left?', { a, b, c, thing });
    answer = a * b - c;
    slips = [a * b, a * b + c, a + b - c];
  } else if (kind === 'times-plus') {
    const thing = tx(pick(['books', 'jars', 'toy cars'], rng));
    prompt = t('A shelf has {a} rows of {b} {thing}, and {c} more on top. How many {thing} are there?', { a, b, c, thing });
    answer = a * b + c;
    slips = [a * b, a + b + c, a * b - c];
  } else if (kind === 'share-plus') {
    const thing = tx(pick(['stickers', 'marbles', 'cards'], rng));
    prompt = t('{a} children share {total} {thing} equally. Then each child gets {c} more. How many {thing} does each child have?', { a, total: a * b, c, thing });
    answer = b + c;
    slips = [b, a * b + c, a + c];
  } else {
    const start = between(30, 70, rng);
    const away = between(11, 25, rng);
    prompt = t('{start} birds sit in a tree. {away} fly away, then {c} come back. How many birds are in the tree?', { start, away, c });
    parts = [start, away, c];
    answer = start - away + c;
    slips = [start - away, start - away - c, start + away + c];
  }
  return { question: '', prompt, spoken: prompt, choices: numberChoices(answer, slips, rng), answer: String(answer), key: kind, parts };
}
