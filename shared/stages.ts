export type StageId = 'early' | 'emerging' | 'independent' | 'sharp';

export type GameId = 'patterns' | 'numbers' | 'shapes' | 'memory' | 'echo' | 'letters' | 'clock' | 'chinese' | 'sorting' | 'talk';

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
  /** What each level practices, for parents: reads after "Working on" and "Doing well with". */
  skills: readonly string[];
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
    skills: [
      'patterns that take turns, like red blue red blue',
      'longer repeating patterns',
      'counting by 2s, 3s, 5s and 10s',
      'number patterns that grow or count down',
    ],
  },
  {
    id: 'numbers',
    name: 'Count & Balance',
    shortName: 'Numbers',
    tagline: 'From counting treats to times tables, fractions, and story problems.',
    accent: '#3d9970',
    softBg: '#eef8f3',
    devPort: 5292,
    minStage: 'early',
    maxTier: 11,
    defaultTierByStage: { early: 1, emerging: 3, independent: 7, sharp: 9 },
    tierLabels: [
      'Count 1–5',
      'Count 1–10',
      'More & Fewer',
      'Make 10',
      'Within 20',
      'Balance Sums',
      'Tens & Ones',
      'Two-Digit Sums',
      'Times Tables',
      'Fractions',
      'Story Problems',
    ],
    skills: [
      'counting out up to 5 things',
      'counting out up to 10 things',
      'telling which group has more or fewer',
      'making 10',
      'adding and taking away within 20',
      'balancing sums like 6 + 5 = 4 + ?',
      'tens and ones in two-digit numbers',
      'adding and taking away two-digit numbers',
      'times tables up to 10 × 10',
      'fractions and simple decimals',
      'two-step story problems',
    ],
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
    defaultTierByStage: { early: 1, emerging: 3, independent: 3, sharp: 4 },
    tierLabels: ['3 Shadows', '4 Shadows', 'Turn to Fit', 'Mirror Images'],
    skills: [
      'matching shapes to three shadows',
      'matching shapes to four shadows',
      'turning shapes to fit',
      'telling a turned shape from its mirror image',
    ],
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
    skills: [
      'remembering 2 pairs',
      'remembering 3 pairs',
      'remembering 6 pairs',
      'remembering 8 pairs',
    ],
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
    skills: [
      'repeating 2 notes',
      'repeating 3 notes',
      'repeating 4 notes',
      'repeating 6 notes',
    ],
  },
  {
    id: 'letters',
    name: 'Letters & Words',
    shortName: 'Letters',
    tagline: 'From first letters and rhymes to reading sentences and spelling.',
    accent: '#8a5fc4',
    softBg: '#f5f0fb',
    devPort: 5296,
    minStage: 'early',
    maxTier: 9,
    defaultTierByStage: { early: 1, emerging: 3, independent: 7, sharp: 8 },
    tierLabels: [
      'Match Letters',
      'Big & Small',
      'First Sounds',
      'Rhymes',
      'Read Words',
      'Build Words',
      'Read Sentences',
      'Spell from Clues',
      'Word Parts',
    ],
    skills: [
      'recognizing capital letters',
      'matching capital and small letters',
      'hearing the first sound in a word',
      'hearing rhymes',
      'sounding out short words',
      'building short words',
      'reading a sentence for its meaning',
      'spelling longer words',
      'word beginnings and endings, like un- and -ful',
    ],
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
    skills: [
      'matching clock faces',
      'reading o’clock times',
      'half past, quarter past and quarter to',
      'working out a time some minutes later',
    ],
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
    tierLabels: ['Hear & Find', 'Read Characters', 'Sounds & Tones', 'Make Words'],
    skills: [
      'understanding spoken Mandarin words',
      'reading single characters',
      'matching characters to sounds and tones',
      'building words from characters',
    ],
  },
  {
    id: 'sorting',
    name: 'Sort & Solve',
    shortName: 'Sorting',
    tagline: 'Sort things that belong together, finish tables, and solve clues.',
    accent: '#a0672c',
    softBg: '#f8f1e8',
    devPort: 5299,
    minStage: 'early',
    maxTier: 6,
    defaultTierByStage: { early: 1, emerging: 3, independent: 4, sharp: 5 },
    tierLabels: ['What Belongs', 'Odd One Out', 'Small Tables', 'Big Tables', 'Clues', 'In Order'],
    skills: [
      'sorting things that belong together',
      'spotting the odd one out',
      'following two rules at once',
      'finishing a table with two rules',
      'using clues with “not” and “or”',
      'putting things in order from clues',
    ],
  },
  {
    id: 'talk',
    name: 'Say It with Pictures',
    shortName: 'Say It',
    tagline: 'Find words, share feelings, and build messages with pictures.',
    accent: '#4f7f3a',
    softBg: '#eff5ec',
    devPort: 5300,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 1, emerging: 2, independent: 4, sharp: 5 },
    tierLabels: ['Hear & Find', 'Feelings', 'What to Say', 'Build a Message', 'Who, What, Where'],
    skills: [
      'matching everyday words to pictures',
      'naming how someone feels',
      'choosing kind and useful words',
      'putting a message together in order',
      'answering who, what, where, when and how',
    ],
  },
];

export function getGameMeta(id: GameId): GameCatalogEntry {
  const found = GAME_CATALOG.find((g) => g.id === id);
  if (!found) throw new Error(`Unknown game: ${id}`);
  return found;
}
