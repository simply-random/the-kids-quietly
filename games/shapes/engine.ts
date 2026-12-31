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

export interface ShapesRound {
  tier: number;
  shadows: ShapePiece[];
  pieces: ShapePiece[];
  spokenPrompt: string;
}

const SHAPE_POOL: readonly { id: ShapeKind; label: string; color: string }[] = [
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

export function generateShapesRound(tier: number, rng: () => number = Math.random): ShapesRound {
  const clamped = Math.max(1, Math.min(4, tier));
  const count = clamped === 1 ? 3 : clamped <= 3 ? 4 : 5;
  const allowRotation = clamped >= 3;
  const angles = [0, 90, 180, 270];

  const picked = shuffle(SHAPE_POOL, rng).slice(0, count);
  const shadows: ShapePiece[] = picked.map((p) => {
    const shadowRotation = allowRotation ? angles[Math.floor(rng() * angles.length)] : 0;
    const pieceRotation = allowRotation ? angles[Math.floor(rng() * angles.length)] : 0;
    return {
      ...p,
      shadowRotation,
      pieceRotation,
    };
  });

  const pieces = shuffle(shadows, rng);

  return {
    tier: clamped,
    shadows,
    pieces,
    spokenPrompt: allowRotation
      ? 'Match each shape to its turned shadow!'
      : 'Match each shape to its shadow!',
  };
}

export function isMatchingShadow(pieceId: ShapeKind, shadowId: ShapeKind): boolean {
  return pieceId === shadowId;
}
