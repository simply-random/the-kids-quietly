export interface NumbersRound {
  tier: number;
  mode: 'count' | 'make10' | 'balance';
  target: number;
  starting: number;
  leftSumLabel?: string;
  berryEmoji: string;
  animalEmoji: string;
  spokenPrompt: string;
}

const ANIMALS = ['🐻', '🦊', '🐼', '🐨', '🐸', '🐰'];
const BERRIES = ['🍓', '🫐', '🍎', '🍒', '🍇', '🍊'];

/**
 * Tier 1 (Early 3-5): Count & Feed 1 to 5 berries
 * Tier 2 (Emerging 5-7): Count & Feed 4 to 10 berries
 * Tier 3 (Independent 7-9): Make 10 (given starting berries, add the rest to reach 10)
 * Tier 4 (Sharp 9+): Balance equation (e.g. 6 + 5 = 4 + ?)
 */
export function generateNumbersRound(tier: number, rng: () => number = Math.random): NumbersRound {
  const clamped = Math.max(1, Math.min(4, tier));
  const animalEmoji = ANIMALS[Math.floor(rng() * ANIMALS.length)];
  const berryEmoji = BERRIES[Math.floor(rng() * BERRIES.length)];

  if (clamped === 1) {
    const target = Math.floor(rng() * 5) + 1;
    return {
      tier: 1,
      mode: 'count',
      target,
      starting: 0,
      berryEmoji,
      animalEmoji,
      spokenPrompt: `Tap ${target} ${target === 1 ? 'treat' : 'treats'}!`,
    };
  }

  if (clamped === 2) {
    const target = Math.floor(rng() * 7) + 4; // 4..10
    return {
      tier: 2,
      mode: 'count',
      target,
      starting: 0,
      berryEmoji,
      animalEmoji,
      spokenPrompt: `Count out ${target} treats!`,
    };
  }

  if (clamped === 3) {
    const starting = Math.floor(rng() * 7) + 2; // 2..8
    return {
      tier: 3,
      mode: 'make10',
      target: 10,
      starting,
      berryEmoji,
      animalEmoji,
      spokenPrompt: `You have ${starting}. Add more to make 10!`,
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
    berryEmoji,
    animalEmoji,
    spokenPrompt: `Balance the scale to match ${a} plus ${b}!`,
  };
}

export function isRoundBalanced(round: NumbersRound, currentCount: number): boolean {
  return currentCount === round.target;
}
