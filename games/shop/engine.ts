import { t, type TextKey } from '../../shared/i18n';

/** Things in the shop, by the name shown under each. Pictures are in pictures.tsx. */
export const GOODS = {
  ball: 'ball',
  book: 'book',
  kite: 'kite',
  cake: 'cake',
  drum: 'drum',
  hat: 'hat',
  cup: 'cup',
  umbrella: 'umbrella',
  boat: 'toy boat',
  balloon: 'balloon',
  candy: 'candy',
  water: 'water',
  house: 'home',
  bread: 'bread',
  coat: 'warm coat',
  shoes: 'shoes',
  soap: 'soap',
} as const satisfies Record<string, TextKey>;
export type GoodId = keyof typeof GOODS;

const FOR_SALE: GoodId[] = ['ball', 'book', 'kite', 'cake', 'drum', 'hat', 'cup', 'umbrella', 'boat', 'balloon'];
/** Worth saving up for. */
const SAVE_FOR: GoodId[] = ['ball', 'book', 'kite', 'drum', 'boat'];
/** Only clear cases: families differ about the rest. */
export const NEEDS: GoodId[] = ['water', 'house', 'bread', 'coat', 'shoes', 'soap'];
export const WANTS: GoodId[] = ['ball', 'kite', 'drum', 'boat', 'balloon', 'candy'];

export interface Priced {
  id: GoodId;
  price: number;
}
export interface Pack {
  count: number;
  cents: number;
}
export interface PlanRow {
  label: TextKey;
  value: string;
  /** What the value comes to, shown as help when it needs working out. */
  worth?: number;
}

export type Scene =
  | { kind: 'buy'; have: number; goods: Priced[] }
  | { kind: 'sort' }
  | { kind: 'pickTwo'; have: number; goods: Priced[] }
  | { kind: 'save'; good: GoodId; cost: number; weekly: number; have: number }
  | { kind: 'packs'; packs: Pack[] }
  | { kind: 'plan'; rows: PlanRow[] };

export interface ShopRound {
  tier: number;
  scene: Scene;
  prompt: string;
  /** Goods, packs like "4x20", or the words on the buttons. */
  choices: string[];
  /** Empty in Pick Two, where every pair the child can pay for is right: see `pairCost`. */
  answer: string;
  /** What this round teaches, for bringing it back later. */
  key: string;
}

export const dollars = (n: number): string => `$${n}`;
export const packId = (p: Pack): string => `${p.count}x${p.cents}`;

export function pairCost(goods: readonly Priced[], ids: readonly string[]): number {
  return goods.filter((g) => ids.includes(g.id)).reduce((sum, g) => sum + g.price, 0);
}

/** The two cheapest things, which can always be paid for. */
export function cheapestPair(goods: readonly Priced[]): string[] {
  return [...goods].sort((a, b) => a.price - b.price).slice(0, 2).map((g) => g.id);
}

/** What has been saved after each week, up to the cost. */
export function savedByWeek({ cost, weekly, have }: { cost: number; weekly: number; have: number }): number[] {
  const out: number[] = [];
  for (let sum = have + weekly; sum <= cost; sum += weekly) out.push(sum);
  return out;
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

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const some = <T>(arr: readonly T[], n: number, rng: Rng): T[] => shuffle(arr, rng).slice(0, n);

/** The answer and three different wrong numbers, the likely slips first. */
function numbers(answer: number, slips: number[], rng: Rng): number[] {
  const out = [answer];
  for (const n of [...slips, answer + 1, answer - 1, answer + 2, answer + 3]) {
    if (out.length < 4 && n > 0 && !out.includes(n)) out.push(n);
  }
  return shuffle(out, rng);
}

/**
 * Tier 1 (Early 3-5): what a few coins can and cannot buy
 * Tier 2 (Emerging 5-7): needs and wants
 * Tier 3: choose two things within the money there is; the choice is the child's
 * Tier 4 (Independent 7-9): how long saving up takes
 * Tier 5 (Sharp 9+): the lowest price for each one, in packs of different sizes
 * Tier 6: plan an amount between saving, sharing and spending, or for a party
 *
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateShopRound(tier: number, previous?: ShopRound, rng: Rng = Math.random, want?: string): ShopRound {
  const make = MAKERS[Math.max(1, Math.min(MAKERS.length, tier)) - 1];
  const same = (a: ShopRound) =>
    !!previous && a.tier === previous.tier && a.prompt === previous.prompt && a.answer === previous.answer;
  let round = make(rng);
  for (let i = 0; i < 400 && (want ? round.key !== want : same(round)); i++) round = make(rng);
  return round;
}

function buyRound(rng: Rng): ShopRound {
  const enough = rng() < 0.5;
  const have = enough ? between(2, 5, rng) : between(3, 6, rng);
  const canPay = some(range(1, have), enough ? 1 : 2, rng);
  const tooMuch = some(range(have + 1, have + 3), enough ? 2 : 1, rng);
  const ids = some(FOR_SALE, 3, rng);
  const goods = [...canPay, ...tooMuch].map((price, i) => ({ id: ids[i], price }));
  return {
    tier: 1,
    scene: { kind: 'buy', have, goods },
    prompt: enough ? t('You have {n} coins. Which one can you buy?', { n: have }) : t('You have {n} coins. Which one costs too much?', { n: have }),
    choices: shuffle(ids, rng),
    answer: enough ? ids[0] : ids[2],
    key: enough ? 'enough' : 'too-much',
  };
}

function sortRound(rng: Rng): ShopRound {
  const need = rng() < 0.5;
  const answer = pick(need ? NEEDS : WANTS, rng);
  return {
    tier: 2,
    scene: { kind: 'sort' },
    prompt: need ? t('Which one do we need to stay healthy and safe?') : t('Which one is fun to have, but we can do without it?'),
    choices: shuffle([answer, ...some(need ? WANTS : NEEDS, 2, rng)], rng),
    answer,
    key: need ? 'need' : 'want',
  };
}

function pickTwoRound(rng: Rng): ShopRound {
  const small = rng() < 0.5;
  const have = small ? between(6, 10, rng) : between(11, 20, rng);
  const ids = some(FOR_SALE, 4, rng);
  let goods: Priced[];
  let pairs: number;
  // Two or three of the six pairs fit, so there is a real choice and guessing does not get far.
  do {
    goods = some(range(2, have - 1), 4, rng).map((price, i) => ({ id: ids[i], price }));
    pairs = goods.flatMap((a, i) => goods.slice(i + 1).filter((b) => a.price + b.price <= have)).length;
  } while (pairs < 2 || pairs > 3);
  return {
    tier: 3,
    scene: { kind: 'pickTwo', have, goods },
    prompt: t('You have {n} coins. Pick two things you can pay for.', { n: have }),
    choices: ids,
    answer: '',
    key: small ? 'to-10' : 'to-20',
  };
}

function saveRound(rng: Rng): ShopRound {
  const started = rng() < 0.5;
  const weekly = between(2, 5, rng);
  const weeks = between(2, 6, rng);
  const have = started ? between(1, 6, rng) : 0;
  const cost = have + weekly * weeks;
  const good = pick(SAVE_FOR, rng);
  const vars = { thing: t(GOODS[good]), cost, weekly, have };
  return {
    tier: 4,
    scene: { kind: 'save', good, cost, weekly, have },
    prompt: started
      ? t('The {thing} costs {cost} coins. You have {have} already and save {weekly} every week. How many weeks will it take?', vars)
      : t('The {thing} costs {cost} coins. You save {weekly} every week. How many weeks will it take?', vars),
    // The usual slip with some already saved: working it out as if starting from nothing.
    choices: numbers(weeks, shuffle([started ? Math.ceil(cost / weekly) : weeks + 1, weeks - 1], rng), rng).map(String),
    answer: String(weeks),
    key: started ? 'some' : 'nothing',
  };
}

function packsRound(rng: Rng): ShopRound {
  const single = rng() < 0.5;
  // In half the rounds the lowest price on show is not the best one.
  const trap = rng() < 0.5;
  for (;;) {
    const counts = single ? [1, ...some(range(3, 6), 2, rng)] : some(range(2, 6), 3, rng);
    const each = some(range(3, 9), 3, rng);
    const packs = counts.map((count, i) => ({ count, cents: count * each[i] }));
    const best = packs[each.indexOf(Math.min(...each))];
    const cents = packs.map((p) => p.cents);
    if (new Set(cents).size < 3 || (best.cents !== Math.min(...cents)) !== trap) continue;
    return {
      tier: 5,
      scene: { kind: 'packs', packs },
      prompt: t('The pencils are all the same. Where does each one cost the least?'),
      choices: shuffle(packs, rng).map(packId),
      answer: packId(best),
      key: single ? 'single' : 'packs',
    };
  }
}

function planRound(rng: Rng): ShopRound {
  const kind = pick(['jars', 'half', 'party'] as const, rng);
  const plan = (rows: PlanRow[], prompt: string, left: number, slips: number[]): ShopRound => ({
    tier: 6,
    scene: { kind: 'plan', rows },
    prompt,
    choices: numbers(left, shuffle(slips, rng), rng).map(dollars),
    answer: dollars(left),
    key: kind,
  });
  const share = between(2, 6, rng);
  if (kind === 'party') {
    const cake = between(8, 15, rng);
    const friends = between(3, 8, rng);
    const drink = between(2, 4, rng);
    const left = between(2, 15, rng);
    const total = cake + friends * drink + left;
    return plan(
      [
        { label: 'Money for the party', value: dollars(total) },
        { label: 'Cake', value: dollars(cake) },
        { label: 'Drinks', value: `${friends} × ${dollars(drink)}`, worth: friends * drink },
      ],
      t('You have {total} dollars for a party. The cake costs {cake}. Drinks for {n} friends cost {drink} each. How much is left?', {
        total, cake, n: friends, drink,
      }),
      left,
      // The usual slips: paying for one drink only, or leaving out the cake.
      [total - cake - drink, left + cake, left + 10],
    );
  }
  if (kind === 'half') {
    const half = between(share + 2, 20, rng);
    return plan(
      [
        { label: 'Money you have', value: dollars(half * 2) },
        { label: 'To save', value: t('half'), worth: half },
        { label: 'To share', value: dollars(share) },
      ],
      t('You have {total} dollars. You save half and share {share}. How much is left to spend?', { total: half * 2, share }),
      half - share,
      [half, half * 2 - share, half + share],
    );
  }
  const save = between(4, 15, rng);
  const left = between(3, 20, rng);
  return plan(
    [
      { label: 'Money you have', value: dollars(save + share + left) },
      { label: 'To save', value: dollars(save) },
      { label: 'To share', value: dollars(share) },
    ],
    t('You have {total} dollars. You save {save} and share {share}. How much is left to spend?', { total: save + share + left, save, share }),
    left,
    [left + share, save + share, left + save],
  );
}

const MAKERS = [buyRound, sortRound, pickTwoRound, saveRound, packsRound, planRound];
