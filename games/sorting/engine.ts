import { t, tx, type TextKey } from '../../shared/i18n';
import type { WordPicture } from '../../shared/WordPictures';

export interface Card {
  shape: 'circle' | 'square' | 'triangle';
  /** Told apart by pattern as well as colour, so it works in black and white. */
  fill: 'solid' | 'striped' | 'open';
  big: boolean;
}

export type Option = { id: string; picture: WordPicture; card?: undefined } | { id: string; card: Card; picture?: undefined };

export interface SortingRound {
  tier: number;
  /** belong: joins a group · odd: does not · grid: finish a table · clues: fits every clue · order: line up from clues */
  mode: 'belong' | 'odd' | 'grid' | 'clues' | 'order';
  key: string;
  prompt: string;
  /** The group to look at. */
  group?: Option[];
  /** A table with one gap. */
  grid?: (Card | null)[];
  columns?: number;
  clues?: string[];
  choices: Option[];
  answer: string;
  /** The animals of an order round, oldest first. */
  line?: string[];
}

type Rng = () => number;
const any = <T>(all: readonly T[], rng: Rng): T => all[Math.floor(rng() * all.length)];

function shuffle<T>(arr: readonly T[], rng: Rng): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const option = (picture: WordPicture): Option => ({ id: picture.id, picture });
const items = (...ids: Extract<WordPicture, { set: 'item' }>['id'][]) => ids.map((id) => option({ set: 'item', id }));
const stickers = (...ids: Extract<WordPicture, { set: 'sticker' }>['id'][]) =>
  ids.map((id) => option({ set: 'sticker', id }));
const animals = (...ids: Extract<WordPicture, { set: 'animal' }>['id'][]) =>
  ids.map((id) => option({ set: 'animal', id }));

export const KINDS: Readonly<Record<string, readonly Option[]>> = {
  animals: [...animals('fox', 'bear', 'owl', 'turtle', 'bunny'), ...items('cat')],
  sky: [...stickers('sun', 'moon', 'star'), ...items('cloud')],
  vehicles: [...items('bus', 'boat'), ...stickers('rocket')],
  plants: stickers('tree', 'leaf', 'flower'),
  toys: items('ball', 'kite', 'drum'),
};
/** Rockets and kites belong in the sky too, so these kinds never meet. */
const MIXED_UP = [
  ['sky', 'vehicles'],
  ['sky', 'toys'],
];

export function canMeet(a: string, b: string): boolean {
  return a !== b && !MIXED_UP.some((pair) => pair.includes(a) && pair.includes(b));
}

const SHAPES = ['circle', 'square', 'triangle'] as const;
const FILLS = ['solid', 'striped', 'open'] as const;
export const cardId = (c: Card) => `${c.big ? 'big' : 'small'}-${c.fill}-${c.shape}`;
const cardOption = (card: Card): Option => ({ id: cardId(card), card });

interface Clue {
  text: TextKey;
  type: 'is' | 'not' | 'or';
  fits: (c: Card) => boolean;
}

const FILL_CLUE = { solid: 'It is filled in.', striped: 'It has stripes.', open: 'It is empty inside.' } as const;
const NOT_FILL_CLUE = {
  solid: 'It is not filled in.',
  striped: 'It does not have stripes.',
  open: 'It is not empty inside.',
} as const;

/** Every clue that is true of this card. */
function trueClues(card: Card): Clue[] {
  const otherShapes = SHAPES.filter((s) => s !== card.shape);
  return [
    { type: 'is', text: `It is a ${card.shape}.` as const, fits: (c) => c.shape === card.shape },
    { type: 'is', text: FILL_CLUE[card.fill], fits: (c) => c.fill === card.fill },
    { type: 'is', text: card.big ? 'It is big.' : 'It is small.', fits: (c) => c.big === card.big },
    ...otherShapes.map((s): Clue => ({ type: 'not', text: `It is not a ${s}.` as const, fits: (c) => c.shape !== s })),
    ...FILLS.filter((f) => f !== card.fill).map(
      (f): Clue => ({ type: 'not', text: NOT_FILL_CLUE[f], fits: (c) => c.fill !== f }),
    ),
    ...otherShapes.map(
      (s): Clue => ({
        type: 'or',
        text: `It is a ${SHAPES.filter((x) => x === s || x === card.shape).join(' or a ')}.` as TextKey,
        fits: (c) => c.shape === s || c.shape === card.shape,
      }),
    ),
  ];
}

/** Whether a card fits a clue, given as the child reads it. */
export const fitsClue = (card: Card, text: string): boolean =>
  SHAPES.flatMap((shape) => FILLS.flatMap((fill) => [true, false].flatMap((big) => trueClues({ shape, fill, big }))))
    .find((c) => t(c.text) === text)!
    .fits(card);

function groupRound(tier: number, rng: Rng, want?: string): SortingRound {
  const names = Object.keys(KINDS);
  const kind = want && names.includes(want) ? want : any(names, rng);
  const members = shuffle(KINDS[kind], rng);
  const others = shuffle(names.filter((n) => canMeet(kind, n)), rng);
  if (tier === 1) {
    return {
      tier: 1,
      mode: 'belong',
      key: kind,
      prompt: t('Which one goes with these?'),
      group: members.slice(0, 2),
      choices: shuffle([members[2], any(KINDS[others[0]], rng), any(KINDS[others[1]], rng)], rng),
      answer: members[2].id,
    };
  }
  const odd = any(KINDS[others[0]], rng);
  return {
    tier: 2,
    mode: 'odd',
    key: kind,
    prompt: t('Which one does not belong?'),
    choices: shuffle([...members.slice(0, 3), odd], rng),
    answer: odd.id,
  };
}

function gridRound(tier: number, rng: Rng): SortingRound {
  const size = tier === 3 ? 2 : 3;
  const shapes = shuffle(SHAPES, rng).slice(0, size);
  const fills = shuffle(FILLS, rng).slice(0, size);
  const cells = shapes.flatMap((shape) => fills.map((fill): Card => ({ shape, fill, big: true })));
  const gap = Math.floor(rng() * cells.length);
  const missing = cells[gap];
  // Each wrong card gets at least one of the two rules wrong.
  const wrong = shuffle(cells.filter((_, i) => i !== gap), rng).slice(0, size === 2 ? 2 : 3);
  return {
    tier,
    mode: 'grid',
    key: 'grid',
    prompt: t('What goes in the gap?'),
    grid: cells.map((c, i) => (i === gap ? null : c)),
    columns: size,
    choices: shuffle([missing, ...wrong], rng).map(cardOption),
    answer: cardId(missing),
  };
}

function cluesRound(rng: Rng, want?: string): SortingRound {
  const key = want === 'not' || want === 'or' ? want : any(['not', 'or'] as const, rng);
  const deck = SHAPES.flatMap((shape) => FILLS.flatMap((fill) => [true, false].map((big): Card => ({ shape, fill, big }))));
  for (;;) {
    const cards = shuffle(deck, rng).slice(0, 6);
    const target = cards[0];
    const clues = shuffle(trueClues(target), rng);
    const chosen = [clues.find((c) => c.type === key)!];
    let left = cards.filter(chosen[0].fits);
    if (left.length === cards.length) continue;
    for (const clue of clues) {
      if (chosen.length === 3 || left.length === 1) break;
      const next = left.filter(clue.fits);
      if (next.length < left.length) {
        chosen.push(clue);
        left = next;
      }
    }
    // Every clue narrows it down, and together they leave one card.
    if (left.length !== 1 || chosen.length < 2) continue;
    if (chosen.some((c) => cards.filter((x) => chosen.every((d) => d === c || d.fits(x))).length === 1)) continue;
    return {
      tier: 5,
      mode: 'clues',
      key,
      prompt: t('Which one am I?'),
      clues: chosen.map((c) => t(c.text)),
      choices: shuffle(cards, rng).map(cardOption),
      answer: cardId(target),
    };
  }
}

const ORDER_QUESTIONS = { oldest: 'Who is the oldest?', youngest: 'Who is the youngest?', second: 'Who is the second oldest?' } as const;

function orderRound(rng: Rng, want?: string): SortingRound {
  const keys = Object.keys(ORDER_QUESTIONS) as (keyof typeof ORDER_QUESTIONS)[];
  const key = keys.find((k) => k === want) ?? any(keys, rng);
  const line = shuffle(KINDS.animals, rng).slice(0, 4);
  const clues = [0, 1, 2].map((i) =>
    rng() < 0.5
      ? t('The {a} is older than the {b}.', { a: tx(line[i].id), b: tx(line[i + 1].id) })
      : t('The {a} is younger than the {b}.', { a: tx(line[i + 1].id), b: tx(line[i].id) }),
  );
  return {
    tier: 6,
    mode: 'order',
    key,
    prompt: t(ORDER_QUESTIONS[key]),
    clues: shuffle(clues, rng),
    choices: shuffle(line, rng),
    line: line.map((o) => o.id),
    answer: line[key === 'oldest' ? 0 : key === 'second' ? 1 : 3].id,
  };
}

/**
 * Tier 1 (Early 3-5): find what goes with a group
 * Tier 2: find what does not belong
 * Tier 3 (Emerging 5-7): finish a 2x2 table, by shape and pattern
 * Tier 4 (Independent 7-9): finish a 3x3 table
 * Tier 5 (Sharp 9+): find the one card that fits every clue
 * Tier 6: put four animals in order from clues
 *
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateSortingRound(tier: number, rng: Rng = Math.random, want?: string): SortingRound {
  const clamped = Math.max(1, Math.min(6, tier));
  if (clamped <= 2) return groupRound(clamped, rng, want);
  if (clamped <= 4) return gridRound(clamped, rng);
  return clamped === 5 ? cluesRound(rng, want) : orderRound(rng, want);
}
