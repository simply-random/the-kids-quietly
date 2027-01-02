import { t } from '../../shared/i18n';

export type ShapeKind =
  | 'house'
  | 'tree'
  | 'star'
  | 'rocket'
  | 'fish'
  | 'moon'
  | 'heart'
  | 'hexagon';

export interface ShapePiece {
  id: ShapeKind;
  label: string;
  color: string;
  shadowRotation: number;
  pieceRotation: number;
}

/** Grid squares making up one block piece, as [column, row]. */
export type Cells = readonly (readonly [number, number])[];

export interface MirrorChoice {
  id: string;
  cells: Cells;
  correct: boolean;
}

export interface MirrorPuzzle {
  target: Cells;
  color: string;
  choices: MirrorChoice[];
}

export interface ShapesRound {
  tier: number;
  /** match: pick the shadow · turn: also turn the piece to fit · mirror: spot the unflipped copy */
  mode: 'match' | 'turn' | 'mirror';
  shadows: ShapePiece[];
  pieces: ShapePiece[];
  puzzles: MirrorPuzzle[];
  spokenPrompt: string;
}

export const SHAPE_POOL: readonly { id: ShapeKind; label: string; color: string }[] = [
  { id: 'house', label: 'House', color: '#e07a5f' },
  { id: 'tree', label: 'Tree', color: '#3d9970' },
  { id: 'star', label: 'Star', color: '#eab308' },
  { id: 'rocket', label: 'Rocket', color: '#5b8def' },
  { id: 'fish', label: 'Fish', color: '#d9779b' },
  { id: 'moon', label: 'Moon', color: '#9b72cf' },
  { id: 'heart', label: 'Heart', color: '#ef6461' },
  { id: 'hexagon', label: 'Hexagon', color: '#45a29e' },
];

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Block pieces that look different from their own mirror image however they are turned. */
export const CHIRAL_BLOCKS: readonly Cells[] = [
  [[0, 0], [0, 1], [0, 2], [1, 2]], // L
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], // P
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], // F
  [[1, 0], [1, 1], [0, 1], [0, 2], [0, 3]], // N
  [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]], // Y
];

const BLOCK_COLORS = ['#e07a5f', '#3d9970', '#5b8def', '#9b72cf', '#45a29e'];

/** Mirrors (optionally) then turns a block clockwise, moved back to the top-left corner. */
export function orientCells(cells: Cells, quarterTurns: number, mirrored = false): Cells {
  let out = cells.map(([x, y]) => [mirrored ? -x : x, y] as [number, number]);
  for (let t = 0; t < ((quarterTurns % 4) + 4) % 4; t++) {
    out = out.map(([x, y]) => [-y, x] as [number, number]);
  }
  const minX = Math.min(...out.map((c) => c[0]));
  const minY = Math.min(...out.map((c) => c[1]));
  return out
    .map(([x, y]) => [x - minX, y - minY] as [number, number])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

function makeMirrorPuzzle(block: Cells, other: Cells, color: string, rng: () => number): MirrorPuzzle {
  const base = Math.floor(rng() * 4);
  const turned = shuffle([1, 2, 3], rng).map((t) => base + t);
  const mirroredTurns = shuffle([0, 1, 2, 3], rng);
  const choices: MirrorChoice[] = [
    { id: 'same', cells: orientCells(block, turned[0]), correct: true },
    { id: 'mirror-a', cells: orientCells(block, mirroredTurns[0], true), correct: false },
    { id: 'mirror-b', cells: orientCells(block, mirroredTurns[1], true), correct: false },
    { id: 'other', cells: orientCells(other, turned[1]), correct: false },
  ];
  return { target: orientCells(block, base), color, choices: shuffle(choices, rng) };
}

const MIRROR_PUZZLES_PER_ROUND = 3;

/**
 * Tier 1 (Early 3-5): 3 shadows, no turning
 * Tier 2 (Emerging 5-7): 4 shadows, no turning
 * Tier 3: 6 shadows, no turning
 * Tier 4 (Independent 7-9): 4 shadows, each piece must be turned to fit
 * Tier 5 (Sharp 9+): find the copy that is only turned, not flipped
 */
export function generateShapesRound(tier: number, rng: () => number = Math.random): ShapesRound {
  const clamped = Math.max(1, Math.min(5, tier));

  if (clamped === 5) {
    const blocks = shuffle(CHIRAL_BLOCKS, rng);
    const colors = shuffle(BLOCK_COLORS, rng);
    return {
      tier: 5,
      mode: 'mirror',
      shadows: [],
      pieces: [],
      puzzles: Array.from({ length: MIRROR_PUZZLES_PER_ROUND }, (_, i) =>
        makeMirrorPuzzle(blocks[i], blocks[i + 1], colors[i], rng),
      ),
      spokenPrompt: t('Find the same shape, turned but not flipped!'),
    };
  }

  const turning = clamped === 4;
  // A hexagon looks the same upside down, so it has no single right way round.
  const pool = turning ? SHAPE_POOL.filter((p) => p.id !== 'hexagon') : SHAPE_POOL;
  const shadows: ShapePiece[] = shuffle(pool, rng)
    .slice(0, [3, 4, 6, 4][clamped - 1])
    .map((p) => {
      const shadowRotation = turning ? Math.floor(rng() * 4) * 90 : 0;
      // Always starts one to three quarter turns away from fitting.
      const pieceRotation = turning ? (shadowRotation + (Math.floor(rng() * 3) + 1) * 90) % 360 : 0;
      return { ...p, shadowRotation, pieceRotation };
    });

  return {
    tier: clamped,
    mode: turning ? 'turn' : 'match',
    shadows,
    pieces: shuffle(shadows, rng),
    puzzles: [],
    spokenPrompt: turning
      ? t('Turn each shape to fit its shadow!')
      : t('Match each shape to its shadow!'),
  };
}

export function isMatchingShadow(pieceId: ShapeKind, shadowId: ShapeKind): boolean {
  return pieceId === shadowId;
}

/** Rotations keep counting up past 360 on screen, so compare them as angles. */
export function isSameTurn(a: number, b: number): boolean {
  return (a - b) % 360 === 0;
}
