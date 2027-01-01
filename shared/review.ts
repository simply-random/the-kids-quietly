import { t, type TextKey } from './i18n';
import type { GameId } from './stages';
import { TALK_WORDS } from './TalkPictures';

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

/** Kinds of question that have a name rather than being shown as they are. */
export const KIND_NAMES = {
  numbers: {
    most: 'which has the most',
    fewest: 'which has the fewest',
    blocks: 'counting tens and ones',
    parts: 'tens and ones as a number',
    compare: 'comparing two-digit numbers',
    'ten-more': '10 more',
    'ten-less': '10 less',
    add: 'adding tens and ones',
    carry: 'adding with carrying',
    subtract: 'taking away tens and ones',
    borrow: 'taking away with borrowing',
    'h-blocks': 'counting hundreds, tens, and ones',
    'h-parts': 'hundreds, tens, and ones as a number',
    'h-compare': 'comparing three-digit numbers',
    'h-more': '10 or 100 more',
    'h-less': '10 or 100 less',
    'h-add': 'adding hundreds',
    'h-carry': 'adding hundreds with carrying',
    'h-subtract': 'taking away hundreds',
    'h-borrow': 'taking away hundreds with borrowing',
    shaded: 'naming a fraction',
    biggest: 'comparing fractions',
    equal: 'equal fractions',
    decimal: 'fractions as decimals',
    'times-minus': 'multiply, then take away',
    'times-plus': 'multiply, then add',
    'share-plus': 'share, then add',
    'minus-plus': 'take away, then add',
  },
  sorting: {
    animals: 'animals',
    sky: 'things in the sky',
    vehicles: 'things that go',
    plants: 'plants',
    toys: 'toys',
    grid: 'two rules at once',
    not: 'clues with “not”',
    or: 'clues with “or”',
    oldest: 'who is oldest',
    youngest: 'who is youngest',
    second: 'second in line',
  },
  clock: {
    ':15': 'quarter past',
    ':30': 'half past',
    ':45': 'quarter to',
    early: 'times like 4:10',
    late: 'times like 4:50',
    'early-minute': 'times like 4:12',
    'late-minute': 'times like 4:52',
    cross: 'going past the hour',
    within: 'minutes in the same hour',
  },
  measure: {
    longest: 'which is the longest',
    shortest: 'which is the shortest',
    penny: 'the penny',
    nickel: 'the nickel',
    dime: 'the dime',
    quarter: 'the quarter',
    start: 'measuring from 0',
    offset: 'measuring from another number',
    same: 'counting coins of one kind',
    mixed: 'counting different coins',
    quarters: 'counting quarters and other coins',
    change: 'change from a dollar',
    more: 'how much more money is needed',
    bills: 'counting bills and quarters',
    cash: 'counting bills and mixed coins',
    written: 'writing prices like $3.05',
    'from-5': 'change from a 5-dollar bill',
    'from-10': 'change from a 10-dollar bill',
    'from-20': 'change from a 20-dollar bill',
    'two-prices': 'adding two prices',
  },
  shop: {
    enough: 'what there is enough money for',
    'too-much': 'what costs too much',
    need: 'things we need',
    want: 'things that are nice to have',
    'to-10': 'choosing with up to 10 coins',
    'to-20': 'choosing with up to 20 coins',
    nothing: 'saving up from nothing',
    some: 'saving up with some already saved',
    packs: 'comparing packs',
    single: 'comparing one with a pack',
    jars: 'saving, sharing and spending',
    half: 'saving half',
    party: 'planning a party',
  },
  draw: {
    straight: 'a straight road',
    slope: 'a sloping road',
    hill: 'a road over a hill',
    valley: 'a road through a valley',
    wave: 'a wavy road',
    zigzag: 'a zigzag road',
    stairs: 'a road like stairs',
    snake: 'a winding road',
    down: 'a line down',
    across: 'a line across',
    plus: 'a plus sign',
    cross: 'a slanted cross',
    circle: 'drawing a circle',
    square: 'drawing a square',
    triangle: 'drawing a triangle',
    diamond: 'drawing a diamond',
    spiral: 'a spiral',
    loop: 'a loop',
    heart: 'drawing a heart',
    butterfly: 'finishing a butterfly',
    house: 'finishing a house',
    fish: 'finishing a fish',
    flower: 'finishing a flower',
    face: 'finishing a face',
    boat: 'finishing a boat',
    sun: 'finishing a sun',
    cat: 'finishing a cat',
  },
  story: {
    teddy: 'the lost teddy story',
    swing: 'the swing story',
    tower: 'the tall tower story',
    knee: 'the scraped knee story',
    rain: 'the rainy walk story',
    birthday: 'the birthday story',
    storm: 'the thunder story',
    picnic: 'the picnic story',
    ball: 'the ball story',
    puppy: 'the muddy puppy story',
    thirsty: 'the water tap story',
    shoes: 'the walk to school story',
  },
  talk: {
    want: 'saying what someone wants',
    feel: 'saying how someone feels',
    like: 'saying what someone likes',
    not: 'saying “not”',
    ask: 'asking a friend',
    who: 'questions with “who”',
    where: 'questions with “where”',
    what: 'questions with “what”',
    when: 'questions with “when”',
    how: 'questions with “how”',
  },
} as const satisfies Record<string, Record<string, TextKey>>;

const kindName = (names: Record<string, TextKey>, key: string): string | undefined =>
  Object.hasOwn(names, key) ? t(names[key]) : undefined;

const LABELS: Partial<Record<GameId, (tier: number, key: string) => string>> = {
  letters: (tier, key) => {
    if (tier === 2) return t('{big} and {small}', { big: key.toUpperCase(), small: key });
    if (tier === 3) return t('“{letter}” sound', { letter: key });
    if (tier === 4) return t('rhymes with {word}', { word: key });
    if (tier === 7) {
      return key === 'has' ? t('reading how many') : t('reading “{word}”', { word: key.replace('-', ' ') });
    }
    return key;
  },
  chinese: (_tier, key) => key,
  numbers: (tier, key) => {
    if (tier <= 2) return t('counting {n}', { n: key });
    if (tier === 4) return `${key} + ${10 - Number(key)}`;
    if (tier === 12) return key.replace('d', ' ÷ ');
    return kindName(KIND_NAMES.numbers, key) ?? key.replace('+', ' + ').replace('-', ' − ').replace('x', ' × ');
  },
  sorting: (_tier, key) => kindName(KIND_NAMES.sorting, key) ?? key,
  patterns: (tier, key) => {
    if (tier <= 3) return t('{kind} pattern', { kind: key });
    if (key === 'growing') return t('growing steps');
    const n = key.slice(1);
    return key.startsWith('-') ? t('counting down by {n}', { n }) : t('counting by {n}s', { n });
  },
  clock: (tier, key) =>
    tier <= 3 ? t("{h} o'clock", { h: key.split(':')[0] }) : (kindName(KIND_NAMES.clock, key) ?? key),
  measure: (tier, key) =>
    tier === 2 ? t('measuring {n} blocks', { n: key }) : (kindName(KIND_NAMES.measure, key) ?? key),
  shop: (_tier, key) => kindName(KIND_NAMES.shop, key) ?? key,
  draw: (tier, key) => (tier >= 4 ? t('writing {what}', { what: key }) : (kindName(KIND_NAMES.draw, key) ?? key)),
  story: (_tier, key) => kindName(KIND_NAMES.story, key) ?? key,
  talk: (tier, key) => {
    if (tier >= 4) return kindName(KIND_NAMES.talk, key) ?? key;
    return Object.hasOwn(TALK_WORDS, key) ? `“${t(TALK_WORDS[key as keyof typeof TALK_WORDS].label)}”` : key;
  },
};

/** Plain words for a parent, newest stumble first. */
export function reviewLabels(gameId: GameId, items: readonly ReviewItem[] | undefined): string[] {
  const label = LABELS[gameId];
  if (!label || !items) return [];
  return [...new Set([...items].sort((a, b) => a.step - b.step || b.last - a.last).map((i) => label(i.tier, i.key)))];
}
