import type { StickerId } from '../../shared/Icons';

export interface MemoryCard {
  uid: string;
  pairId: StickerId;
  label: string;
  matched: boolean;
}

export interface MemoryDeck {
  tier: number;
  cols: number;
  cards: MemoryCard[];
}

const SYMBOLS: readonly { id: StickerId; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'sun', label: 'Sun' },
  { id: 'flower', label: 'Flower' },
  { id: 'rocket', label: 'Rocket' },
  { id: 'heart', label: 'Heart' },
  { id: 'moon', label: 'Moon' },
  { id: 'fish', label: 'Fish' },
  { id: 'tree', label: 'Tree' },
];

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Tier 1 (Early 3-5): 2x2 (2 pairs)
 * Tier 2 (Emerging 5-7): 3x2 (3 pairs)
 * Tier 3 (Independent 7-9): 4x3 (6 pairs)
 * Tier 4 (Sharp 9+): 4x4 (8 pairs)
 */
export function createMemoryDeck(tier: number, rng: () => number = Math.random): MemoryDeck {
  const clamped = Math.max(1, Math.min(4, tier));
  const pairCount = clamped === 1 ? 2 : clamped === 2 ? 3 : clamped === 3 ? 6 : 8;
  const cols = clamped === 1 ? 2 : clamped === 2 ? 3 : 4;

  const chosen = shuffle(SYMBOLS, rng).slice(0, pairCount);
  const raw: MemoryCard[] = [];
  for (const sym of chosen) {
    raw.push({ uid: `${sym.id}-a`, pairId: sym.id, label: sym.label, matched: false });
    raw.push({ uid: `${sym.id}-b`, pairId: sym.id, label: sym.label, matched: false });
  }

  return {
    tier: clamped,
    cols,
    cards: shuffle(raw, rng),
  };
}

export function isAllMatched(cards: readonly MemoryCard[]): boolean {
  return cards.length > 0 && cards.every((c) => c.matched);
}

/** Turning over new cards is how the game is played; only a pair the child could have known about is a miss. */
export function isForgottenPair(
  cards: readonly MemoryCard[],
  seen: ReadonlySet<string>,
  first: MemoryCard,
  second: MemoryCard,
): boolean {
  const mate = cards.find((c) => c.pairId === first.pairId && c.uid !== first.uid);
  return seen.has(second.uid) || (!!mate && seen.has(mate.uid));
}

/** Bigger boards leave more to remember, so allow for them before judging the level. */
export function memoryMisses(forgotten: number, pairs: number): number {
  return Math.floor(forgotten / Math.max(1, pairs / 3));
}
