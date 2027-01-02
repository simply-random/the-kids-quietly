import { t } from '../../shared/i18n';

export type PatternShape = 'circle' | 'square' | 'triangle' | 'star' | 'diamond';

export interface PatternToken {
  id: string;
  color: string;
  shape: PatternShape;
  label?: string;
}

export interface PatternRound {
  tier: number;
  /** The cars shown, without the missing one. */
  sequence: PatternToken[];
  /** Where in the train the missing car goes. At the end if not set. */
  gap?: number;
  answer: PatternToken;
  choices: PatternToken[];
  spokenPrompt: string;
  /** The kind of pattern, for bringing it back later. The first level has only one kind, so none. */
  key?: string;
}

export const PALETTE: readonly PatternToken[] = [
  { id: 'coral-circle', color: '#e07a5f', shape: 'circle' },
  { id: 'blue-square', color: '#5b8def', shape: 'square' },
  { id: 'green-triangle', color: '#3d9970', shape: 'triangle' },
  { id: 'gold-star', color: '#eab308', shape: 'star' },
  { id: 'berry-diamond', color: '#d9779b', shape: 'diamond' },
];

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeNumberToken(n: number, color: string): PatternToken {
  return {
    id: `num-${n}`,
    color,
    shape: 'square',
    label: String(n),
  };
}

/**
 * Tier 1 (Early 3-5): ABAB color+shape train cars (4 shown, 5th missing)
 * Tier 2 (Emerging 5-7): AABB or ABC patterns (5 shown, 6th missing)
 * Tier 3: a car missing from the middle of a repeating pattern
 * Tier 4 (Independent 7-9): Skip-counting (+2, +3, +5, +10)
 * Tier 5 (Sharp 9+): Growing step or descending number sequences
 *
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generatePatternRound(
  tier: number,
  rng: () => number = Math.random,
  want?: string,
): PatternRound {
  let round = makePatternRound(tier, rng);
  // Every key turns up often, so asking again is quick.
  for (let i = 0; want && round.key !== want && i < 400; i++) round = makePatternRound(tier, rng);
  return round;
}

function makePatternRound(tier: number, rng: () => number): PatternRound {
  const clampedTier = Math.max(1, Math.min(5, tier));

  if (clampedTier === 1) {
    const picked = shuffle(PALETTE, rng);
    const [a, b, c] = picked;
    const sequence = [a, b, a, b];
    const answer = a;
    const choices = shuffle([answer, b, c], rng);
    return {
      tier: 1,
      sequence,
      answer,
      choices,
      spokenPrompt: t('Which train car comes next?'),
    };
  }

  if (clampedTier === 2) {
    const picked = shuffle(PALETTE, rng);
    const [a, b, c, d] = picked;
    const isABC = rng() > 0.5;
    const sequence = isABC ? [a, b, c, a, b] : [a, a, b, b, a];
    const answer = isABC ? c : a;
    const distractors = isABC ? [a, b] : [b, d];
    const choices = shuffle([answer, ...distractors], rng);
    return {
      tier: 2,
      sequence,
      answer,
      choices,
      spokenPrompt: t('Find the next piece in the pattern!'),
      key: isABC ? 'ABC' : 'AABB',
    };
  }

  if (clampedTier === 3) {
    const [a, b, c] = shuffle(PALETTE, rng);
    const kinds = { AB: [a, b, a, b, a, b], AABB: [a, a, b, b, a, a], ABC: [a, b, c, a, b, c] };
    const key = (['AB', 'AABB', 'ABC'] as const)[Math.floor(rng() * 3)];
    const train = kinds[key];
    const gap = Math.floor(rng() * 4) + 1; // never the first or last car
    return {
      tier: 3,
      sequence: train.filter((_, i) => i !== gap),
      gap,
      answer: train[gap],
      choices: shuffle([a, b, c], rng),
      spokenPrompt: t('Which train car is missing?'),
      key,
    };
  }

  if (clampedTier === 4) {
    const steps = [2, 3, 5, 10];
    const step = steps[Math.floor(rng() * steps.length)];
    const start = (Math.floor(rng() * 4) + 1) * step;
    const color = '#5b8def';
    const nums = [0, 1, 2, 3].map((i) => start + i * step);
    const answerNum = start + 4 * step;
    const answer = makeNumberToken(answerNum, color);
    const d1 = makeNumberToken(answerNum + step, color);
    const d2 = makeNumberToken(Math.max(1, answerNum - Math.max(1, Math.floor(step / 2))), color);
    const d3 = makeNumberToken(answerNum + 1, color);
    const uniqueDistractors = [d1, d2, d3].filter((x) => x.id !== answer.id).slice(0, 2);
    return {
      tier: 4,
      sequence: nums.map((n) => makeNumberToken(n, color)),
      answer,
      choices: shuffle([answer, ...uniqueDistractors], rng),
      spokenPrompt: t('What number comes next?'),
      key: `+${step}`,
    };
  }

  // Tier 5: +1, +2, +3, +4 growing difference OR countdown
  const color = '#e07a5f';
  const growing = rng() > 0.4;
  let nums: number[];
  let answerNum: number;
  let key = 'growing';
  if (growing) {
    const start = Math.floor(rng() * 5) + 1;
    nums = [start, start + 1, start + 3, start + 6];
    answerNum = start + 10;
  } else {
    const step = [3, 4, 6][Math.floor(rng() * 3)];
    const start = 24 + Math.floor(rng() * 12);
    nums = [0, 1, 2, 3].map((i) => start - i * step);
    answerNum = start - 4 * step;
    key = `-${step}`;
  }
  const answer = makeNumberToken(answerNum, color);
  const d1 = makeNumberToken(answerNum + 2, color);
  // Near zero, step the other way so a wrong choice never equals the answer.
  const d2 = makeNumberToken(answerNum >= 3 ? answerNum - 2 : answerNum + 1, color);
  return {
    tier: 5,
    sequence: nums.map((n) => makeNumberToken(n, color)),
    answer,
    choices: shuffle([answer, d1, d2], rng),
    spokenPrompt: t('What number completes the sequence?'),
    key,
  };
}

export function isCorrectPatternChoice(round: PatternRound, choiceId: string): boolean {
  return round.answer.id === choiceId;
}
