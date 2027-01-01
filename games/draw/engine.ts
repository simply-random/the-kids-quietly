import { t } from '../../shared/i18n';
import type { WordPicture } from '../../shared/WordPictures';
import { CHARACTERS, distance, LETTERS, PICTURES, ROADS, SHAPES, type Character, type PicturePart, type Pt, type Stroke } from './paths';

/** Who travels along the road, and where to. */
export const TRIPS: readonly { from: WordPicture; to: WordPicture }[] = [
  { from: { set: 'item', id: 'bird' }, to: { set: 'sticker', id: 'tree' } },
  { from: { set: 'item', id: 'bus' }, to: { set: 'item', id: 'house' } },
  { from: { set: 'item', id: 'bug' }, to: { set: 'sticker', id: 'leaf' } },
  { from: { set: 'item', id: 'cat' }, to: { set: 'item', id: 'ball' } },
  { from: { set: 'animal', id: 'turtle' }, to: { set: 'item', id: 'water' } },
  { from: { set: 'sticker', id: 'rocket' }, to: { set: 'sticker', id: 'moon' } },
  { from: { set: 'animal', id: 'bunny' }, to: { set: 'sticker', id: 'flower' } },
  { from: { set: 'item', id: 'boat' }, to: { set: 'item', id: 'mountain' } },
];

export interface DrawRound {
  tier: number;
  kind: 'road' | 'shape' | 'picture' | 'letter' | 'character';
  /** What was drawn, and what comes back later if it was hard. */
  key: string;
  prompt: string;
  /** What the child draws, in order. */
  strokes: readonly Stroke[];
  /** How far from the line a finger still counts. */
  reach: number;
  trip?: (typeof TRIPS)[number];
  parts?: readonly PicturePart[];
  character?: Character;
}

/** Wide for small hands, narrower for writing. */
export const REACH = [40, 34, 32, 27, 27] as const;

/**
 * Tier 1 (Early 3–5): follow a wide road
 * Tier 2: trace lines and shapes
 * Tier 3 (Emerging 5–7): draw what a picture is missing
 * Tier 4 (Independent 7–9): letters and numbers
 * Tier 5 (Sharp 9+): Chinese characters, in stroke order
 *
 * `previous` is the last key, so nothing comes up twice in a row; `want` is an earlier one to ask again.
 */
export function generateDrawRound(tier: number, previous?: string, rng: () => number = Math.random, want?: string): DrawRound {
  const clamped = Math.max(1, Math.min(5, tier));
  const choose = (keys: readonly string[]): string => {
    if (want && keys.includes(want)) return want;
    const fresh = keys.filter((k) => k !== previous);
    return fresh[Math.floor(rng() * fresh.length)];
  };
  const base = { tier: clamped, reach: REACH[clamped - 1] };
  switch (clamped) {
    case 1: {
      const key = choose(Object.keys(ROADS));
      const trip = TRIPS[Math.floor(rng() * TRIPS.length)];
      return { ...base, kind: 'road', key, strokes: [ROADS[key]], trip, prompt: t('Follow the road with your finger.') };
    }
    case 2: {
      const key = choose(Object.keys(SHAPES));
      return { ...base, kind: 'shape', key, strokes: SHAPES[key], prompt: t('Trace the line with your finger.') };
    }
    case 3: {
      const key = choose(Object.keys(PICTURES));
      const parts = PICTURES[key];
      return {
        ...base,
        kind: 'picture',
        key,
        parts,
        strokes: parts.filter((p) => p.missing).map((p) => p.line),
        prompt: t('Something is missing. Finish the picture.'),
      };
    }
    case 4: {
      const key = choose(Object.keys(LETTERS));
      const prompt = /\d/.test(key)
        ? t('Write the number {n}.', { n: key })
        : key === key.toUpperCase()
          ? t('Write the capital letter {letter}.', { letter: key })
          : t('Write the small letter {letter}.', { letter: key });
      return { ...base, kind: 'letter', key, strokes: LETTERS[key], prompt };
    }
    default: {
      const key = choose(CHARACTERS.map((c) => c.word));
      const character = CHARACTERS.find((c) => c.word === key)!;
      return { ...base, kind: 'character', key, character, strokes: character.strokes, prompt: t('Write the character.') };
    }
  }
}

/** Not started. */
export const NOT_YET = -1;

/**
 * Moves along a stroke to the point nearest the finger, looking only a little way ahead. Corners may be cut,
 * but a child who scribbles or jumps picks up again where the line was left. `at` is the last point reached.
 */
export function follow(stroke: Stroke, at: number, from: Pt, to: Pt, reach: number): number {
  const end = stroke.length - 1;
  const steps = Math.max(1, Math.ceil(distance(from, to) / (reach / 3)));
  const ahead = Math.round(reach / 3);
  let now = at;
  for (let i = 0; i <= steps && now < end; i++) {
    const finger: Pt = [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps];
    if (now === NOT_YET) {
      if (distance(stroke[0], finger) > reach) continue;
      now = 0;
    }
    let nearest = Math.min(reach, distance(stroke[now], finger));
    for (let k = now + 1, last = Math.min(end, now + ahead); k <= last; k++) {
      const d = distance(stroke[k], finger);
      if (d < nearest) {
        nearest = d;
        now = k;
      }
    }
    // Nearly there is there.
    if (end - now <= ahead / 2 && distance(stroke[end], finger) <= reach * 0.6) now = end;
  }
  return now;
}

export const isDone = (stroke: Stroke, at: number): boolean => at >= stroke.length - 1;

/** Whether the finger is well away from the part of the line being drawn. */
export const isAstray = (stroke: Stroke, at: number, finger: Pt, reach: number): boolean =>
  !stroke.slice(Math.max(0, at - 12), at + 13).some((p) => distance(p, finger) <= reach * 1.5);

/** Wandering off now and then is normal at any age, so only every second time counts against the level. */
export const missesFrom = (slips: number): number => Math.floor(slips / 2);

/** Which way the line goes from here, in degrees, for the arrow. */
export function heading(stroke: Stroke, at: number): number {
  const a = stroke[Math.max(0, Math.min(at, stroke.length - 2))];
  const b = stroke[Math.min(stroke.length - 1, Math.max(0, at) + 3)];
  return a && b ? (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI : 0;
}
