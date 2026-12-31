import type { GameId } from './stages';

/** Something a child stumbled on, waiting to come back. */
export interface ReviewItem {
  tier: number;
  /** What was asked, in the game's own terms: a letter, a word, a time, a sum. */
  key: string;
  /** Times it has been answered cleanly since the last stumble. */
  step: number;
  /** The child's round count in this game when it was last asked. */
  last: number;
}

/** What a finished round asked, and whether the child needed help or a second try. */
export interface AskedItem {
  tier: number;
  key?: string;
  stumbled: boolean;
  /** One right answer among a few choices, so misses need weighing (see weighMisses). */
  pickOne?: boolean;
}

/** Rounds to wait before asking again, growing each time it goes well. After the last, it is learned. */
export const REVIEW_GAPS: readonly number[] = [2, 5, 12];
export const MAX_REVIEW_ITEMS = 20;
export const REVIEW_KEY_PATTERN = /^[A-Za-z0-9:+\u4e00-\u9fff-]{1,16}$/;

const dueAt = (item: ReviewItem) => item.last + REVIEW_GAPS[item.step];
const isSame = (item: ReviewItem, asked: { tier: number; key?: string }) =>
  item.tier === asked.tier && item.key === asked.key;

/** The list after a round, where `round` is the child's new round count. */
export function updateReview(
  items: readonly ReviewItem[],
  asked: AskedItem,
  round: number,
): { items: ReviewItem[]; wasReview: boolean } {
  const { tier, key, stumbled } = asked;
  if (!key) return { items: [...items], wasReview: false };
  const known = items.find((i) => isSame(i, asked));
  const wasReview = !!known && dueAt(known) <= round - 1;
  const others = items.filter((i) => i !== known);
  if (stumbled) {
    return { items: [...others, { tier, key, step: 0, last: round }].slice(-MAX_REVIEW_ITEMS), wasReview };
  }
  // Getting it right by chance before it was due proves little, so it keeps its place.
  if (!known || !wasReview) return { items: [...items], wasReview: false };
  const step = known.step + 1;
  return { items: step < REVIEW_GAPS.length ? [...others, { ...known, step, last: round }] : others, wasReview };
}

/**
 * The item to ask next, if one is due. Never two in a row, so hard things always sit between
 * fresh ones, and only from this level or the one below.
 */
export function pickReview(
  record: { roundsCompleted: number; review?: ReviewItem[]; lastReview?: number },
  tier: number,
  avoidKey?: string,
): ReviewItem | undefined {
  const round = record.roundsCompleted;
  if (record.lastReview === round) return undefined;
  return (record.review ?? [])
    .filter((i) => (i.tier === tier || i.tier === tier - 1) && i.key !== avoidKey && dueAt(i) <= round)
    .sort((a, b) => dueAt(a) - dueAt(b))[0];
}

const LABELS: Partial<Record<GameId, (tier: number, key: string) => string>> = {
  letters: (tier, key) => {
    if (tier === 2) return `${key.toUpperCase()} and ${key}`;
    if (tier === 3) return `“${key}” sound`;
    if (tier === 4) return `rhymes with ${key}`;
    if (tier === 7) return key === 'has' ? 'reading how many' : `reading “${key.replace('-', ' ')}”`;
    return key;
  },
  chinese: (_tier, key) => key,
  numbers: (tier, key) => {
    if (tier <= 2) return `counting ${key}`;
    if (tier === 4) return `${key} + ${10 - Number(key)}`;
    const names: Record<string, string> = {
      most: 'which has the most',
      fewest: 'which has the fewest',
      add: 'adding tens and ones',
      carry: 'adding with carrying',
      subtract: 'taking away tens and ones',
      borrow: 'taking away with borrowing',
      shaded: 'naming a fraction',
      biggest: 'comparing fractions',
      equal: 'equal fractions',
      decimal: 'fractions as decimals',
      'times-minus': 'multiply, then take away',
      'times-plus': 'multiply, then add',
      'share-plus': 'share, then add',
      'minus-plus': 'take away, then add',
    };
    return names[key] ?? key.replace('+', ' + ').replace('-', ' − ').replace('x', ' × ');
  },
  sorting: (_tier, key) => {
    const names: Record<string, string> = {
      sky: 'things in the sky',
      vehicles: 'things that go',
      grid: 'two rules at once',
      not: 'clues with “not”',
      or: 'clues with “or”',
      second: 'second in line',
    };
    return names[key] ?? key;
  },
  patterns: (tier, key) => {
    if (tier === 2) return `${key} pattern`;
    if (key === 'growing') return 'growing steps';
    return key.startsWith('-') ? `counting down by ${key.slice(1)}` : `counting by ${key.slice(1)}s`;
  },
  clock: (tier, key) => {
    if (tier <= 2) return key.replace(':00', " o'clock");
    const names: Record<string, string> = {
      ':15': 'quarter past',
      ':30': 'half past',
      ':45': 'quarter to',
      cross: 'going past the hour',
      within: 'minutes in the same hour',
    };
    return names[key] ?? key;
  },
};

/** Plain words for a parent, newest stumble first. */
export function reviewLabels(gameId: GameId, items: readonly ReviewItem[] | undefined): string[] {
  const label = LABELS[gameId];
  if (!label || !items) return [];
  return [...new Set([...items].sort((a, b) => a.step - b.step || b.last - a.last).map((i) => label(i.tier, i.key)))];
}
