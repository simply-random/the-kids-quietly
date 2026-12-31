export interface EchoRound {
  tier: number;
  barCount: number;
  sequence: number[];
}

/**
 * Tier 1 (Early 3-5): 4 xylophone bars, 2-note echo
 * Tier 2 (Emerging 5-7): 5 bars, 3-note echo
 * Tier 3 (Independent 7-9): 6 bars, 4-note melody
 * Tier 4 (Sharp 9+): 6 bars, 6-note melody
 */
export function generateEchoRound(tier: number, rng: () => number = Math.random): EchoRound {
  const clamped = Math.max(1, Math.min(4, tier));
  const barCount = clamped === 1 ? 4 : clamped === 2 ? 5 : 6;
  const length = clamped === 1 ? 2 : clamped === 2 ? 3 : clamped === 3 ? 4 : 6;

  const sequence: number[] = [];
  for (let i = 0; i < length; i++) {
    let pick = Math.floor(rng() * barCount);
    // Avoid 3 identical notes in a row so melodies stay musical
    if (i >= 2 && sequence[i - 1] === pick && sequence[i - 2] === pick) {
      pick = (pick + 1) % barCount;
    }
    sequence.push(pick);
  }

  return { tier: clamped, barCount, sequence };
}

export function evaluateEchoTap(
  sequence: readonly number[],
  progressIndex: number,
  barIndex: number,
): 'correct' | 'completed' | 'retry' {
  if (sequence[progressIndex] !== barIndex) return 'retry';
  return progressIndex + 1 >= sequence.length ? 'completed' : 'correct';
}
