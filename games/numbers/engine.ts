import { t } from '../../shared/i18n';
import {
  compareQuiz, divideQuiz, fractionQuiz, hundredsQuiz, storyQuiz, tensOnesQuiz, threeDigitQuiz, timesQuiz, twoDigitQuiz, within20Quiz,
  type Quiz,
} from './quiz';
import type { AvatarId } from '../../shared/profiles';

export type TreatKind = 'berry' | 'apple' | 'star' | 'acorn';

export interface NumbersRound {
  tier: number;
  /** quiz: pick an answer; the others fill a bowl. */
  mode: 'count' | 'make10' | 'balance' | 'quiz';
  quiz?: Quiz;
  target: number;
  starting: number;
  leftSumLabel?: string;
  treatKind: TreatKind;
  animalId: AvatarId;
  spokenPrompt: string;
  /** What this round teaches, for bringing it back later: the count, the starting number or the sum. */
  key: string;
}

const ANIMALS: readonly AvatarId[] = ['bear', 'fox', 'owl', 'turtle', 'bunny', 'whale'];
const TREATS: readonly TreatKind[] = ['berry', 'apple', 'star', 'acorn'];

/**
 * Tier 1 (Early 3-5): Count & Feed 1 to 5 treats
 * Tier 2 (Emerging 5-7): Count & Feed 4 to 10 treats
 * Tier 3 (Emerging 5-7): Which group has the most or fewest
 * Tier 4: Make 10 (given starting treats, add the rest to reach 10)
 * Tier 5: Add and take away within 20
 * Tier 6: Balance equation (e.g. 6 + 5 = 4 + ?)
 * Tier 7 (Independent 7-9): Tens and ones
 * Tier 8: Add and take away two-digit numbers
 * Tier 9: Hundreds, tens and ones
 * Tier 10: Add and take away within 1,000
 * Tier 11 (Sharp 9+): Times tables
 * Tier 12: Division
 * Tier 13: Fractions and simple decimals
 * Tier 14: Two-step story problems
 *
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateNumbersRound(
  tier: number,
  rng: () => number = Math.random,
  want?: string,
): NumbersRound {
  let round = makeNumbersRound(tier, rng);
  // The rarest key, one exact sum, is about one round in 300, so this always finds it in an instant.
  for (let i = 0; want && round.key !== want && i < 6000; i++) round = makeNumbersRound(tier, rng);
  return round;
}

function makeNumbersRound(tier: number, rng: () => number): NumbersRound {
  const clamped = Math.max(1, Math.min(14, tier));
  const animalId = ANIMALS[Math.floor(rng() * ANIMALS.length)];
  const treatKind = TREATS[Math.floor(rng() * TREATS.length)];

  const makeQuiz = QUIZZES[clamped];
  if (makeQuiz) {
    const quiz = makeQuiz(rng);
    return {
      tier: clamped,
      mode: 'quiz',
      quiz,
      target: 0,
      starting: 0,
      treatKind,
      animalId,
      spokenPrompt: quiz.spoken,
      key: quiz.key,
    };
  }

  if (clamped === 1) {
    const target = Math.floor(rng() * 5) + 1;
    return {
      tier: 1,
      mode: 'count',
      target,
      starting: 0,
      treatKind,
      animalId,
      spokenPrompt:
        target === 1
          ? t('Tap 1 treat, then the check mark!')
          : t('Tap {n} treats, then the check mark!', { n: target }),
      key: String(target),
    };
  }

  if (clamped === 2) {
    const target = Math.floor(rng() * 7) + 4; // 4..10
    return {
      tier: 2,
      mode: 'count',
      target,
      starting: 0,
      treatKind,
      animalId,
      spokenPrompt: t('Count out {n} treats!', { n: target }),
      key: String(target),
    };
  }

  if (clamped === 4) {
    const starting = Math.floor(rng() * 7) + 2; // 2..8
    return {
      tier: 4,
      mode: 'make10',
      target: 10,
      starting,
      treatKind,
      animalId,
      spokenPrompt: t('You have {n}. Add more to make 10!', { n: starting }),
      key: String(starting),
    };
  }

  // Tier 6: Balance (a + b = c + ?)
  const a = Math.floor(rng() * 6) + 3; // 3..8
  const b = Math.floor(rng() * 6) + 2; // 2..7
  const total = a + b;
  const starting = Math.floor(rng() * (total - 3)) + 2;
  return {
    tier: 6,
    mode: 'balance',
    target: total,
    starting,
    leftSumLabel: `${a} + ${b}`,
    treatKind,
    animalId,
    spokenPrompt: t('Balance the scale to match {a} plus {b}!', { a, b }),
    key: `${a}+${b}`,
  };
}

/** Most treats the bowl holds: above every target, so running out of room never gives the answer away. */
export const MAX_TREATS = 20;

const QUIZZES: Partial<Record<number, (rng: () => number) => Quiz>> = {
  3: compareQuiz,
  5: within20Quiz,
  7: tensOnesQuiz,
  8: twoDigitQuiz,
  9: hundredsQuiz,
  10: threeDigitQuiz,
  11: timesQuiz,
  12: divideQuiz,
  13: fractionQuiz,
  14: storyQuiz,
};

export type CountCheck = 'match' | 'under' | 'over';

/** Judges the child's count once they say they are done. */
export function checkCount(round: NumbersRound, currentCount: number): CountCheck {
  if (currentCount === round.target) return 'match';
  return currentCount < round.target ? 'under' : 'over';
}

export function countHint(round: NumbersRound, currentCount: number): string {
  const diff = round.target - currentCount;
  if (diff > 0) return t('{n} more to go', { n: diff });
  if (diff < 0) return t('{n} too many', { n: -diff });
  return t('That looks right! Tap the check mark');
}
