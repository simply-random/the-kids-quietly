export type StageId = 'early' | 'emerging' | 'independent' | 'sharp';

export type GameId = 'patterns' | 'numbers' | 'shapes' | 'memory' | 'echo' | 'letters' | 'clock' | 'chinese' | 'sorting' | 'talk' | 'measure' | 'shop' | 'draw' | 'story';

/** Every card on the home page: the games, and two pages that are not games. */
export type PageId = GameId | 'board' | 'paint';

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

export type TopicId = 'math' | 'words' | 'draw' | 'thinking';

/** Headings on the home page, in order. GAME_CATALOG keeps each topic's games together. */
export const TOPICS: readonly { id: TopicId; name: string }[] = [
  { id: 'math', name: 'Math' },
  { id: 'words', name: 'Words & Talking' },
  { id: 'draw', name: 'Drawing & Writing' },
  { id: 'thinking', name: 'Logic, Memory & Music' },
];

export interface GameCatalogEntry {
  id: GameId;
  topic: TopicId;
  name: string;
  shortName: string;
  /** Under the picture on the home page: what a parent needs to know, in a few words. */
  intro: string;
  accent: string;
  softBg: string;
  devPort: number;
  minStage: StageId;
  maxTier: number;
  defaultTierByStage: Record<StageId, number>;
  /** The hardest level ages 3–5 move up to by themselves. A grown-up can still choose a harder one. */
  earlyTopTier: number;
  tierLabels: readonly string[];
  /** What each level practices, for parents: reads after "Working on" and "Doing well with". */
  skills: readonly string[];
}

export const GAME_CATALOG: readonly GameCatalogEntry[] = [
  {
    id: 'numbers',
    topic: 'math',
    name: 'Count & Balance',
    shortName: 'Numbers',
    intro: 'Count, add, multiply, and divide',
    accent: '#3d9970',
    softBg: '#eef8f3',
    devPort: 5292,
    minStage: 'early',
    maxTier: 14,
    defaultTierByStage: { early: 1, emerging: 3, independent: 7, sharp: 11 },
    earlyTopTier: 3,
    tierLabels: [
      'Count 1–5',
      'Count 1–10',
      'More & Fewer',
      'Make 10',
      'Within 20',
      'Balance Sums',
      'Tens & Ones',
      'Two-Digit Sums',
      'Hundreds',
      'Three-Digit Sums',
      'Times Tables',
      'Division',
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
      'hundreds, tens, and ones in numbers up to 1,000',
      'adding and taking away within 1,000',
      'times tables up to 10 × 10',
      'sharing equally, like 24 ÷ 4',
      'fractions and simple decimals',
      'two-step story problems',
    ],
  },
  {
    id: 'shapes',
    topic: 'math',
    name: 'Shadow & Shapes',
    shortName: 'Shapes',
    intro: 'Match, turn, and flip shapes',
    accent: '#5b8def',
    softBg: '#eff4fe',
    devPort: 5293,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 2, emerging: 4, independent: 4, sharp: 5 },
    earlyTopTier: 3,
    tierLabels: ['3 Shadows', '4 Shadows', '6 Shadows', 'Turn to Fit', 'Mirror Images'],
    skills: [
      'matching shapes to three shadows',
      'matching shapes to four shadows',
      'matching shapes to six shadows',
      'turning shapes to fit',
      'telling a turned shape from its mirror image',
    ],
  },
  {
    id: 'patterns',
    topic: 'math',
    name: 'Pattern Train',
    shortName: 'Patterns',
    intro: 'Spot the pattern and find what comes next',
    accent: '#e07a5f',
    softBg: '#fdf2ee',
    devPort: 5291,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 1, emerging: 2, independent: 4, sharp: 5 },
    earlyTopTier: 3,
    tierLabels: ['ABAB Colors', 'AABB & ABC', 'Missing Car', 'Skip Counting', 'Number Patterns'],
    skills: [
      'patterns that take turns, like red blue red blue',
      'longer repeating patterns',
      'finding what is missing from a pattern',
      'counting by 2s, 3s, 5s and 10s',
      'number patterns that grow or count down',
    ],
  },
  {
    id: 'clock',
    topic: 'math',
    name: 'Tick Tock',
    shortName: 'Clock',
    intro: 'Learn to tell the time',
    accent: '#2f8582',
    softBg: '#ecf6f5',
    devPort: 5297,
    minStage: 'early',
    maxTier: 7,
    defaultTierByStage: { early: 2, emerging: 3, independent: 4, sharp: 6 },
    earlyTopTier: 3,
    tierLabels: ['Match Clocks', 'Short Hand', "O'Clock", 'Half & Quarter', 'Five Minutes', 'To the Minute', 'Minutes Later'],
    skills: [
      'matching clock faces',
      'finding the number the short hand points to',
      'reading o’clock times',
      'half past, quarter past and quarter to',
      'reading times like 4:35',
      'reading times like 4:37',
      'working out a time some minutes later',
    ],
  },
  {
    id: 'measure',
    topic: 'math',
    name: 'Coins & Rulers',
    shortName: 'Measure',
    intro: 'Compare lengths, measure, and count money',
    accent: '#8a6d14',
    softBg: '#f8f3e1',
    devPort: 5302,
    minStage: 'early',
    maxTier: 8,
    defaultTierByStage: { early: 1, emerging: 2, independent: 4, sharp: 6 },
    earlyTopTier: 2,
    tierLabels: [
      'Long & Short',
      'Count Blocks',
      'Name Coins',
      'Read a Ruler',
      'Count Coins',
      'Making Change',
      'Bills & Coins',
      'Change from Bills',
    ],
    skills: [
      'telling which is longest or shortest',
      'measuring with blocks',
      'knowing each coin and its value',
      'measuring with a ruler',
      'counting a handful of coins',
      'working out change and how much more is needed',
      'counting bills and coins, and writing prices like $3.05',
      'adding prices and working out change from bills',
    ],
  },
  {
    id: 'shop',
    topic: 'math',
    name: 'Little Shop',
    shortName: 'Shop',
    intro: 'Choose, save, and plan with money',
    accent: '#b5522b',
    softBg: '#fbf0ea',
    devPort: 5303,
    minStage: 'early',
    maxTier: 6,
    defaultTierByStage: { early: 1, emerging: 2, independent: 4, sharp: 5 },
    earlyTopTier: 2,
    tierLabels: ['Can I Buy It?', 'Need or Want', 'Pick Two', 'Save Up', 'Better Buy', 'Plan the Money'],
    skills: [
      'telling whether there is enough money',
      'telling needs from wants',
      'choosing things that fit the money there is',
      'working out how long saving up takes',
      'finding the lowest price for each one',
      'planning money to save, share, and spend',
    ],
  },
  {
    id: 'letters',
    topic: 'words',
    name: 'Letters & Words',
    shortName: 'Letters',
    intro: 'Learn letters, then read and spell',
    accent: '#8a5fc4',
    softBg: '#f5f0fb',
    devPort: 5296,
    minStage: 'early',
    maxTier: 9,
    defaultTierByStage: { early: 2, emerging: 3, independent: 7, sharp: 8 },
    earlyTopTier: 4,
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
    id: 'talk',
    topic: 'words',
    name: 'Say It with Pictures',
    shortName: 'Say It',
    intro: 'Name feelings and learn what to say',
    accent: '#4f7f3a',
    softBg: '#eff5ec',
    devPort: 5300,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 1, emerging: 2, independent: 4, sharp: 5 },
    earlyTopTier: 3,
    tierLabels: ['Hear & Find', 'Feelings', 'What to Say', 'Build a Message', 'Who, What, Where'],
    skills: [
      'matching everyday words to pictures',
      'naming how someone feels',
      'choosing kind and useful words',
      'putting a message together in order',
      'answering who, what, where, when and how',
    ],
  },
  {
    id: 'story',
    topic: 'words',
    name: 'Story Time',
    shortName: 'Stories',
    intro: 'Help tell a short picture story',
    accent: '#9c4668',
    softBg: '#faeef3',
    devPort: 5306,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 1, emerging: 3, independent: 5, sharp: 5 },
    earlyTopTier: 3,
    tierLabels: ['How They Feel', 'What They Say', 'What Comes Next', 'Put in Order', 'Why It Happened'],
    skills: [
      'telling how someone in a story feels',
      'choosing what someone in a story could say',
      'telling what comes next in a story',
      'putting a story in order',
      'saying why something happened in a story',
    ],
  },
  {
    id: 'chinese',
    topic: 'words',
    name: 'Chinese Words',
    shortName: 'Chinese',
    intro: 'Learn to hear and read Chinese words',
    accent: '#c0392b',
    softBg: '#fbeeec',
    devPort: 5298,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 1, emerging: 3, independent: 4, sharp: 5 },
    earlyTopTier: 2,
    tierLabels: ['Hear & Find', 'Match Characters', 'Read Characters', 'Sounds & Tones', 'Make Words'],
    skills: [
      'understanding spoken Mandarin words',
      'matching characters by how they look',
      'reading single characters',
      'matching characters to sounds and tones',
      'building words from characters',
    ],
  },
  {
    id: 'draw',
    topic: 'draw',
    name: 'Trace & Draw',
    shortName: 'Trace',
    intro: 'Trace shapes, pictures, and letters',
    accent: '#c2571a',
    softBg: '#fdf1e9',
    devPort: 5304,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 1, emerging: 3, independent: 4, sharp: 5 },
    earlyTopTier: 3,
    tierLabels: ['Follow the Road', 'Lines & Shapes', 'Finish the Picture', 'Letters & Numbers', 'Write Characters'],
    skills: [
      'steering a finger along a road',
      'tracing lines and shapes',
      'drawing the missing part of a picture',
      'writing letters and numbers',
      'writing characters in stroke order',
    ],
  },
  {
    id: 'sorting',
    topic: 'thinking',
    name: 'Sort & Solve',
    shortName: 'Sorting',
    intro: 'Group things and solve logic puzzles',
    accent: '#a0672c',
    softBg: '#f8f1e8',
    devPort: 5299,
    minStage: 'early',
    maxTier: 6,
    defaultTierByStage: { early: 1, emerging: 3, independent: 4, sharp: 5 },
    earlyTopTier: 3,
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
    id: 'memory',
    topic: 'thinking',
    name: 'Little Memory',
    shortName: 'Memory',
    intro: 'Flip cards and remember the pairs',
    accent: '#d9779b',
    softBg: '#fcf1f5',
    devPort: 5294,
    minStage: 'early',
    maxTier: 5,
    defaultTierByStage: { early: 2, emerging: 2, independent: 4, sharp: 5 },
    earlyTopTier: 3,
    tierLabels: ['2×2 Cozy', '2×3 Gentle', '2×4 Steady', '3×4 Classic', '4×4 Sharp'],
    skills: [
      'remembering 2 pairs',
      'remembering 3 pairs',
      'remembering 4 pairs',
      'remembering 6 pairs',
      'remembering 8 pairs',
    ],
  },
  {
    id: 'echo',
    topic: 'thinking',
    name: 'Sound & Echo',
    shortName: 'Music',
    intro: 'Play music and copy short tunes',
    accent: '#eab308',
    softBg: '#fefae8',
    devPort: 5295,
    minStage: 'early',
    maxTier: 4,
    defaultTierByStage: { early: 1, emerging: 2, independent: 3, sharp: 4 },
    earlyTopTier: 2,
    tierLabels: ['2-Note Echo', '3-Note Echo', '4-Note Melody', '6-Note Melody'],
    skills: [
      'repeating 2 notes',
      'repeating 3 notes',
      'repeating 4 notes',
      'repeating 6 notes',
    ],
  },
];

/** The talking board has a page like the games, but no levels, rounds or progress. */
export const TALK_BOARD = { id: 'board', name: 'Talking Board', topic: 'words', accent: '#2f6f9f', softBg: '#eaf2f8', devPort: 5301 } as const;

/** Free drawing is the same kind of page. */
export const FREE_DRAWING = { id: 'paint', name: 'Free Drawing', topic: 'draw', accent: '#3f7be0', softBg: '#ecf2fd', devPort: 5305 } as const;

/** Every card a grown-up can hide. */
export const PAGE_IDS: readonly PageId[] = [...GAME_CATALOG.map((g) => g.id), TALK_BOARD.id, FREE_DRAWING.id];

export function getGameMeta(id: GameId): GameCatalogEntry {
  const found = GAME_CATALOG.find((g) => g.id === id);
  if (!found) throw new Error(`Unknown game: ${id}`);
  return found;
}
