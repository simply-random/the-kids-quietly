import { t, type TextKey } from '../../shared/i18n';

export type Thing = 'pencil' | 'ribbon' | 'brush';
export type CoinId = 'penny' | 'nickel' | 'dime' | 'quarter';

/** US coins. For another currency, change these, their drawings in pictures.tsx, and `money`. */
export const COINS: Record<CoinId, { cents: number; name: TextKey; find: TextKey }> = {
  penny: { cents: 1, name: 'penny', find: 'Which coin is the penny?' },
  nickel: { cents: 5, name: 'nickel', find: 'Which coin is the nickel?' },
  dime: { cents: 10, name: 'dime', find: 'Which coin is the dime?' },
  quarter: { cents: 25, name: 'quarter', find: 'Which coin is the quarter?' },
};
const COIN_IDS = Object.keys(COINS) as CoinId[];
export const money = (cents: number): string => `${cents}¢`;
/** With a dollar sign, as on a price tag: $3.05. */
export const dollars = (cents: number): string => `$${(cents / 100).toFixed(2)}`;
export const total = (coins: readonly CoinId[]): number => coins.reduce((sum, c) => sum + COINS[c].cents, 0);

const THING_ASKS: Record<Thing, TextKey> = {
  pencil: 'How long is the pencil?',
  ribbon: 'How long is the ribbon?',
  brush: 'How long is the brush?',
};
const THINGS = Object.keys(THING_ASKS) as Thing[];

/** The ruler is this many cm long, and the longest thing in any picture fits it. */
export const RULER = 12;

export type Scene =
  /** The choices are things of these lengths. */
  | { kind: 'lengths'; thing: Thing }
  | { kind: 'blocks'; thing: Thing; length: number }
  /** The choices are coins. */
  | { kind: 'pickCoin' }
  | { kind: 'coins'; coins: CoinId[] }
  | { kind: 'ruler'; thing: Thing; start: number; length: number }
  | { kind: 'price'; cents: number }
  /** Bills by their worth in dollars. */
  | { kind: 'cash'; bills: number[]; coins: CoinId[] }
  | { kind: 'written'; dollars: number; cents: number }
  /** What it costs and what is handed over, in cents. */
  | { kind: 'pay'; price: number; paid: number }
  | { kind: 'prices'; prices: [number, number] };

export interface MeasureRound {
  tier: number;
  scene: Scene;
  prompt: string;
  /** Lengths, coins, or the words on the buttons. */
  choices: string[];
  answer: string;
  /** What this round teaches, for bringing it back later. */
  key: string;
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

/** The answer and three different wrong numbers, the likely slips first. */
function numbers(answer: number, slips: number[], min: number, max: number, rng: Rng): number[] {
  const out = [answer];
  for (const n of [...slips, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]) {
    if (out.length < 4 && n >= min && n <= max && !out.includes(n)) out.push(n);
  }
  return shuffle(out, rng);
}

/**
 * Tier 1 (Early 3-5): which is the longest or shortest
 * Tier 2 (Emerging 5-7): how many blocks long
 * Tier 3: know each coin
 * Tier 4 (Independent 7-9): read a ruler, also when the thing does not start at 0
 * Tier 5: add up some coins
 * Tier 6 (Sharp 9+): change from a dollar, and how much more is needed
 * Tier 7: bills and coins together, and writing an amount like $3.05
 * Tier 8: change from bills, and adding two prices
 *
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateMeasureRound(tier: number, previous?: MeasureRound, rng: Rng = Math.random, want?: string): MeasureRound {
  const make = MAKERS[Math.max(1, Math.min(MAKERS.length, tier)) - 1];
  const same = (a: MeasureRound) =>
    !!previous && a.prompt === previous.prompt && a.answer === previous.answer && a.tier === previous.tier;
  let round = make(rng);
  for (let i = 0; i < 400 && (want ? round.key !== want : same(round)); i++) round = make(rng);
  return round;
}

function lengthsRound(rng: Rng): MeasureRound {
  const longest = rng() < 0.5;
  // At least two apart, so the difference is easy to see.
  const shortest = between(3, 5, rng);
  const middle = shortest + between(2, 3, rng);
  const lengths = [shortest, middle, middle + between(2, 4, rng)];
  return {
    tier: 1,
    scene: { kind: 'lengths', thing: pick(THINGS, rng) },
    prompt: longest ? t('Which one is the longest?') : t('Which one is the shortest?'),
    choices: shuffle(lengths, rng).map(String),
    answer: String(longest ? lengths[2] : lengths[0]),
    key: longest ? 'longest' : 'shortest',
  };
}

function blocksRound(rng: Rng): MeasureRound {
  const length = between(2, 10, rng);
  return {
    tier: 2,
    scene: { kind: 'blocks', thing: pick(THINGS, rng), length },
    prompt: t('How many blocks long is it?'),
    choices: numbers(length, shuffle([length + 1, length - 1], rng), 1, RULER, rng).map(String),
    answer: String(length),
    key: String(length),
  };
}

function pickCoinRound(rng: Rng): MeasureRound {
  const coin = pick(COIN_IDS, rng);
  const { cents, find } = COINS[coin];
  const byName = rng() < 0.5;
  return {
    tier: 3,
    scene: { kind: 'pickCoin' },
    prompt: byName ? t(find) : cents === 1 ? t('Which coin is worth 1 cent?') : t('Which coin is worth {n} cents?', { n: cents }),
    choices: shuffle(COIN_IDS, rng),
    answer: coin,
    key: coin,
  };
}

function rulerRound(rng: Rng): MeasureRound {
  const offset = rng() < 0.5;
  const length = between(3, 8, rng);
  const start = offset ? between(1, RULER - length, rng) : 0;
  const thing = pick(THINGS, rng);
  const end = start + length;
  // The usual slips: reading off where it ends, or counting the marks instead of the spaces.
  const slips = offset ? [end, length + 1, length - 1] : [length + 1, length - 1];
  return {
    tier: 4,
    scene: { kind: 'ruler', thing, start, length },
    prompt: t(THING_ASKS[thing]),
    choices: numbers(length, slips, 1, RULER, rng).map((n) => `${n} cm`),
    answer: `${length} cm`,
    key: offset ? 'offset' : 'start',
  };
}

const repeat = (coin: CoinId, n: number): CoinId[] => Array.from({ length: n }, () => coin);

/** Biggest coins first, which is the easiest way to add them up. */
function someCoins(kind: 'same' | 'mixed' | 'quarters', rng: Rng): CoinId[] {
  if (kind === 'same') return repeat(pick(['nickel', 'dime'] as const, rng), between(2, 6, rng));
  if (kind === 'quarters') {
    return [...repeat('quarter', between(1, 2, rng)), ...repeat('dime', between(0, 2, rng)), ...repeat('nickel', between(1, 2, rng))];
  }
  return [...repeat('dime', between(1, 3, rng)), ...repeat('nickel', between(0, 2, rng)), ...repeat('penny', between(1, 4, rng))];
}

function coinsRound(rng: Rng): MeasureRound {
  const kind = pick(['same', 'mixed', 'quarters'] as const, rng);
  const coins = someCoins(kind, rng);
  const sum = total(coins);
  return {
    tier: 5,
    scene: { kind: 'coins', coins },
    prompt: t('How much money is this?'),
    choices: numbers(sum, shuffle([sum + 5, sum - 5, sum + 10, sum - 10, coins.length], rng), 1, 120, rng).map(money),
    answer: money(sum),
    key: kind,
  };
}

function changeRound(rng: Rng): MeasureRound {
  const change = rng() < 0.5;
  if (change) {
    const price = between(2, 19, rng) * 5;
    const back = 100 - price;
    return {
      tier: 6,
      scene: { kind: 'price', cents: price },
      prompt: t('This costs {n} cents. You pay with one dollar. How much change do you get?', { n: price }),
      // The usual slips: a ten too many (100 − 65 as 45), or giving back the price.
      choices: numbers(back, [back + 10, ...shuffle([back - 10, back + 5, back - 5, price], rng)], 1, 99, rng).map(money),
      answer: money(back),
      key: 'change',
    };
  }
  const coins = someCoins(pick(['same', 'mixed', 'quarters'] as const, rng), rng);
  const have = total(coins);
  const need = between(2, 9, rng) * 5;
  const price = have + need;
  return {
    tier: 6,
    scene: { kind: 'coins', coins },
    prompt: t('You have these coins. You want to buy something for {n} cents. How much more do you need?', { n: price }),
    choices: numbers(need, shuffle([need + 10, need - 10, need + 5, need - 5], rng), 1, 120, rng).map(money),
    answer: money(need),
    key: 'more',
  };
}

function cashRound(rng: Rng): MeasureRound {
  const kind = pick(['bills', 'cash', 'written'] as const, rng);
  const choices = (sum: number, slips: number[]) => numbers(sum, slips, 1, 10_000, rng).map(dollars);
  if (kind === 'written') {
    const whole = between(2, 9, rng);
    // Under ten cents half the time, where the zero is easily forgotten.
    const cents = rng() < 0.5 ? between(2, 9, rng) : between(11, 99, rng);
    const sum = whole * 100 + cents;
    return {
      tier: 7,
      scene: { kind, dollars: whole, cents },
      prompt: t('Which price is {d} dollars and {c} cents?', { d: whole, c: cents }),
      // The usual slips: $3.50 for 5 cents, or the dollars and cents the wrong way round.
      choices: choices(sum, cents < 10 ? [whole * 100 + cents * 10, whole * 10 + cents, cents * 100 + whole] : [whole * 10 + Math.floor(cents / 10), cents * 100 + whole, sum + 100]),
      answer: dollars(sum),
      key: kind,
    };
  }
  const big = [...(rng() < 0.4 ? [10] : []), ...(rng() < 0.5 ? [5] : [])];
  // Four at most, which fit side by side on a small phone.
  const bills = [...big, ...Array.from({ length: between(1, Math.min(3, 4 - big.length), rng) }, () => 1)];
  const coins = kind === 'bills' ? repeat('quarter', between(1, 3, rng)) : someCoins(pick(['mixed', 'quarters'] as const, rng), rng);
  const sum = bills.reduce((a, b) => a + b, 0) * 100 + total(coins);
  return {
    tier: 7,
    scene: { kind: 'cash', bills, coins },
    prompt: t('How much money is this?'),
    choices: choices(sum, shuffle(kind === 'bills' ? [sum + 25, sum - 25, sum + 100, sum - 100] : [sum + 5, sum - 5, sum + 10, sum + 100], rng)),
    answer: dollars(sum),
    key: kind,
  };
}

/** Prices end in 5 or 0, and never in a whole dollar. */
const somePrice = (from: number, to: number, rng: Rng): number => between(from, to, rng) * 100 + between(1, 19, rng) * 5;

function billChangeRound(rng: Rng): MeasureRound {
  const kind = pick(['from-5', 'from-10', 'from-20', 'two-prices'] as const, rng);
  if (kind === 'two-prices') {
    const prices: [number, number] = [somePrice(1, 9, rng), somePrice(1, 9, rng)];
    const sum = prices[0] + prices[1];
    const carries = (prices[0] % 100) + (prices[1] % 100) >= 100;
    return {
      tier: 8,
      scene: { kind: 'prices', prices },
      prompt: t('How much do these two cost together?'),
      // The usual slip: forgetting that the cents made another dollar, or adding one that they did not.
      choices: numbers(sum, [carries ? sum - 100 : sum + 100, ...shuffle([sum + 10, sum - 10, sum + 5], rng)], 1, 10_000, rng).map(dollars),
      answer: dollars(sum),
      key: kind,
    };
  }
  const bill = { 'from-5': 5, 'from-10': 10, 'from-20': 20 }[kind];
  // A 20 only pays for what a 10 could not.
  const price = somePrice(bill === 20 ? 10 : 1, bill - 1, rng);
  const back = bill * 100 - price;
  // The usual slip is a dollar too many: 5.00 − 3.45 as 2.55.
  const flipped = (bill - Math.floor(price / 100)) * 100 + (price % 100);
  return {
    tier: 8,
    scene: { kind: 'pay', price, paid: bill * 100 },
    prompt: t('This costs {price}. You pay with a {n}-dollar bill. How much change do you get?', { price: dollars(price), n: bill }),
    choices: numbers(back, [back + 100, ...shuffle([flipped, back + 10, back - 10], rng)], 1, 10_000, rng).map(dollars),
    answer: dollars(back),
    key: kind,
  };
}

/** Counting up from the price: first to the next whole dollar, then to what was paid. */
export function countUp(price: number, paid: number): { add: number; to: number }[] {
  const next = Math.ceil(price / 100) * 100;
  return [
    { add: next - price, to: next },
    { add: paid - next, to: paid },
  ].filter((step) => step.add > 0);
}

const MAKERS = [lengthsRound, blocksRound, pickCoinRound, rulerRound, coinsRound, changeRound, cashRound, billChangeRound];
