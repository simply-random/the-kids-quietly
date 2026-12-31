export interface MemoryCard {
  uid: string;
  pairId: string;
  emoji: string;
  label: string;
  matched: boolean;
}

export interface MemoryDeck {
  tier: number;
  cols: number;
  cards: MemoryCard[];
}

const SYMBOLS: readonly { id: string; emoji: string; label: string }[] = [
  { id: 'fox', emoji: '🦊', label: 'Fox' },
  { id: 'whale', emoji: '🐳', label: 'Whale' },
  { id: 'sunflower', emoji: '🌻', label: 'Sunflower' },
  { id: 'butterfly', emoji: '🦋', label: 'Butterfly' },
  { id: 'strawberry', emoji: '🍓', label: 'Strawberry' },
  { id: 'turtle', emoji: '🐢', label: 'Turtle' },
  { id: 'owl', emoji: '🦉', label: 'Owl' },
  { id: 'rocket', emoji: '🚀', label: 'Rocket' },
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
    raw.push({ uid: `${sym.id}-a`, pairId: sym.id, emoji: sym.emoji, label: sym.label, matched: false });
    raw.push({ uid: `${sym.id}-b`, pairId: sym.id, emoji: sym.emoji, label: sym.label, matched: false });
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
