import type { AvatarId } from '../../shared/profiles';

export type TreatKind = 'berry' | 'apple' | 'star' | 'acorn';

export interface NumbersRound {
  tier: number;
  mode: 'count' | 'make10' | 'balance';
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
 * Tier 3 (Independent 7-9): Make 10 (given starting treats, add the rest to reach 10)
 * Tier 4 (Sharp 9+): Balance equation (e.g. 6 + 5 = 4 + ?)
 *
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateNumbersRound(
  tier: number,
  rng: () => number = Math.random,
  want?: string,
): NumbersRound {
  let round = makeNumbersRound(tier, rng);
  // Every key turns up often, so asking again is quick.
  for (let i = 0; want && round.key !== want && i < 400; i++) round = makeNumbersRound(tier, rng);
  return round;
}

function makeNumbersRound(tier: number, rng: () => number): NumbersRound {
  const clamped = Math.max(1, Math.min(4, tier));
  const animalId = ANIMALS[Math.floor(rng() * ANIMALS.length)];
  const treatKind = TREATS[Math.floor(rng() * TREATS.length)];

  if (clamped === 1) {
    const target = Math.floor(rng() * 5) + 1;
    return {
      tier: 1,
      mode: 'count',
      target,
      starting: 0,
      treatKind,
      animalId,
      spokenPrompt: `Tap ${target} ${target === 1 ? 'treat' : 'treats'}, then the check mark!`,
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
      spokenPrompt: `Count out ${target} treats!`,
      key: String(target),
    };
  }

  if (clamped === 3) {
    const starting = Math.floor(rng() * 7) + 2; // 2..8
    return {
      tier: 3,
      mode: 'make10',
      target: 10,
      starting,
      treatKind,
      animalId,
      spokenPrompt: `You have ${starting}. Add more to make 10!`,
      key: String(starting),
    };
  }

  // Tier 4: Balance (a + b = c + ?)
  const a = Math.floor(rng() * 6) + 3; // 3..8
  const b = Math.floor(rng() * 6) + 2; // 2..7
  const total = a + b;
  const starting = Math.floor(rng() * (total - 3)) + 2;
  return {
    tier: 4,
    mode: 'balance',
    target: total,
    starting,
    leftSumLabel: `${a} + ${b}`,
    treatKind,
    animalId,
    spokenPrompt: `Balance the scale to match ${a} plus ${b}!`,
    key: `${a}+${b}`,
  };
}

/** Most treats the bowl holds: above every target, so running out of room never gives the answer away. */
export const MAX_TREATS = 20;

export type CountCheck = 'match' | 'under' | 'over';

/** Judges the child's count once they say they are done. */
export function checkCount(round: NumbersRound, currentCount: number): CountCheck {
  if (currentCount === round.target) return 'match';
  return currentCount < round.target ? 'under' : 'over';
}

export function countHint(round: NumbersRound, currentCount: number): string {
  const diff = round.target - currentCount;
  if (diff > 0) return `${diff} more to go`;
  if (diff < 0) return `${-diff} too many`;
  return 'That looks right! Tap the check mark';
}
