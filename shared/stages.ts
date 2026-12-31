export type StageId = 'early' | 'emerging' | 'independent' | 'sharp';

export type GameId = 'patterns' | 'numbers' | 'shapes' | 'memory' | 'echo' | 'letters' | 'clock' | 'chinese';

export interface StageConfig {
  id: StageId;
  order: number;
  label: string;
  ageRange: string;
  description: string;
  showTextLabels: boolean;
  showHintButton: boolean;
  showTierPicker: boolean;
  requireParentGateForSettings: boolean;
  hintAfterMisses: number;
}

export const STAGES: Record<StageId, StageConfig> = {
  early: {
    id: 'early',
    order: 1,
    label: 'Early',
    ageRange: '3–5',
    description: 'Picture-first tiles, simple button bar, gentle auto-hints, and a Sticker Jar.',
    showTextLabels: false,
    showHintButton: false,
    showTierPicker: false,
    requireParentGateForSettings: true,
    hintAfterMisses: 2,
  },
  emerging: {
    id: 'emerging',
    order: 2,
    label: 'Emerging',
    ageRange: '5–7',
    description: 'Icons with short words, a Hint button, and richer puzzles.',
    showTextLabels: true,
    showHintButton: true,
    showTierPicker: false,
    requireParentGateForSettings: true,
    hintAfterMisses: 2,
  },
  independent: {
    id: 'independent',
    order: 3,
    label: 'Independent',
    ageRange: '7–9',
    description: 'Every game with its level, selectable challenge tiers, and deeper logic.',
    showTextLabels: true,
    showHintButton: true,
    showTierPicker: true,
    requireParentGateForSettings: false,
    hintAfterMisses: 3,
  },
  sharp: {
    id: 'sharp',
    order: 4,
    label: 'Sharp',
    ageRange: '9+',
    description: 'Clean minimal hub, full challenge tiers, and self-paced exploration.',
    showTextLabels: true,
    showHintButton: true,
    showTierPicker: true,
    requireParentGateForSettings: false,
    hintAfterMisses: 4,
  },
};

export const STAGE_LIST: readonly StageConfig[] = [
  STAGES.early,
  STAGES.emerging,
  STAGES.independent,
  STAGES.sharp,
];

export interface GameCatalogEntry {
  id: GameId;
  name: string;
  shortName: string;
  tagline: string;
  accent: string;
  softBg: string;
  devPort: number;
  minStage: StageId;
  maxTier: number;
  defaultTierByStage: Record<StageId, number>;
  tierLabels: readonly string[];
}

export const GAME_CATALOG: readonly GameCatalogEntry[] = [
  {
    id: 'patterns',
    name: 'Pattern Train',
    shortName: 'Patterns',
    tagline: 'Complete the train cars—from color rhythms to number sequences.',
    accent: '#e07a5f',
    softBg: '#fdf2ee',
    devPort: 5291,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['ABAB Colors', 'AABB & ABC', 'Skip Counting', 'Number Patterns'],
  },
  {
    id: 'numbers',
    name: 'Count & Balance',
    shortName: 'Numbers',
    tagline: 'Feed berries to count, make 10, and balance equations.',
    accent: '#3d9970',
    softBg: '#eef8f3',
    devPort: 5292,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['Count 1–5', 'Count 1–10', 'Make 10', 'Balance Sums'],
  },
  {
    id: 'shapes',
    name: 'Shadow & Shapes',
    shortName: 'Shapes',
    tagline: 'Match silhouettes, turn pieces to fit, and spot mirror images.',
    accent: '#5b8def',
    softBg: '#eff4fe',
    devPort: 5293,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['3 Shadows', '4 Shadows', 'Turn to Fit', 'Mirror Images'],
  },
  {
    id: 'memory',
    name: 'Little Memory',
    shortName: 'Memory',
    tagline: 'Flip warm illustrated tiles to find matching pairs.',
    accent: '#d9779b',
    softBg: '#fcf1f5',
    devPort: 5294,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['2×2 Cozy', '2×3 Gentle', '3×4 Classic', '4×4 Sharp'],
  },
  {
    id: 'echo',
    name: 'Sound & Echo',
    shortName: 'Music',
    tagline: 'Play a warm pentatonic xylophone or echo gentle melodies.',
    accent: '#eab308',
    softBg: '#fefae8',
    devPort: 5295,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['2-Note Echo', '3-Note Echo', '4-Note Melody', '6-Note Melody'],
  },
  {
    id: 'letters',
    name: 'Letters & Words',
    shortName: 'Letters',
    tagline: 'Match letters, hear first sounds, and build words.',
    accent: '#8a5fc4',
    softBg: '#f5f0fb',
    devPort: 5296,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['Match Letters', 'First Sounds', 'Build Words', 'Spell from Clues'],
  },
  {
    id: 'clock',
    name: 'Tick Tock',
    shortName: 'Clock',
    tagline: 'Match clocks, read the time, and work out what comes later.',
    accent: '#2f8582',
    softBg: '#ecf6f5',
    devPort: 5297,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['Match Clocks', "O'Clock", 'Half & Quarter', 'Minutes Later'],
  },
  {
    id: 'chinese',
    name: 'Chinese Words',
    shortName: 'Chinese',
    tagline: 'Hear Mandarin words, read characters, and build new words.',
    accent: '#c0392b',
    softBg: '#fbeeec',
    devPort: 5298,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    tierLabels: ['Hear & Find', 'Read Characters', 'Sounds & Tones', 'Build Words'],
  },
];

export function getGameMeta(id: GameId): GameCatalogEntry {
  const found = GAME_CATALOG.find((g) => g.id === id);
  if (!found) throw new Error(`Unknown game: ${id}`);
  return found;
}
