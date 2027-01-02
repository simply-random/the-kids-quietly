import { t, tx, type TextKey } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { CHIRAL_BLOCKS, isMatchingShadow, orientCells, SHAPE_POOL, type Cells, type MirrorPuzzle, type ShapeKind, type ShapesRound } from './engine';

/** A piece laid on a shadow. Whether it is turned the right way is for the board to see. */
export const layOn = (piece: ShapeKind, shadow: ShapeKind, turnedRight: boolean): string => `${piece}|${shadow}|${turnedRight ? 'fits' : 'turned'}`;
export const shadowOf = (choice: string): ShapeKind => choice.split('|')[1] as ShapeKind;

const nameOf = (id: string): string => tx(SHAPE_POOL.find((s) => s.id === id)?.label ?? id);
/** What to look for in the outline. */
const OUTLINE: Record<ShapeKind, TextKey> = {
  house: 'Look for a pointed roof and straight walls.',
  tree: 'Look for a pointed top and a short trunk.',
  star: 'Look for five sharp points.',
  rocket: 'Look for a pointed nose and two fins.',
  fish: 'Look for a round body and a tail.',
  moon: 'Look for a thin, curved shape.',
  heart: 'Look for two round bumps.',
  hexagon: 'Look for six straight sides.',
};

const round = (tier: number, ids: ShapeKind[], turns: [shadow: number, piece: number][] = []): ShapesRound => {
  const shadows = ids.map((id, i) => ({ ...SHAPE_POOL.find((s) => s.id === id)!, shadowRotation: turns[i]?.[0] ?? 0, pieceRotation: turns[i]?.[1] ?? 0 }));
  return { tier, mode: turns.length ? 'turn' : 'match', shadows, pieces: [...shadows].reverse(), puzzles: [], spokenPrompt: '' };
};
const mirror = (block: Cells, other: Cells, color: string): ShapesRound => {
  const puzzle: MirrorPuzzle = {
    target: block,
    color,
    choices: [
      { id: 'mirror-a', cells: orientCells(block, 1, true), correct: false },
      { id: 'same', cells: orientCells(block, 1), correct: true },
      { id: 'other', cells: orientCells(other, 2), correct: false },
      { id: 'mirror-b', cells: orientCells(block, 2, true), correct: false },
    ],
  };
  return { tier: 5, mode: 'mirror', shadows: [], pieces: [], puzzles: [puzzle], spokenPrompt: '' };
};

function lesson(tier: number): LessonStep<ShapesRound>[] {
  if (tier === 4) {
    const r = round(4, ['house', 'fish'], [[90, 0], [0, 180]]);
    return [
      { say: t('The shadows are lying another way round. They are still the same shapes.'), round: r },
      { say: t('The fish was upside down. Two turns, and it fits its shadow.'), round: r, at: 1 },
      { say: t('The house needed one turn. Turning never changes a shape.'), round: r, at: 2 },
      { say: t('Your turn! Turn each shape with the round arrow. When it looks like its shadow, tap the shadow.'), round: round(4, ['rocket', 'heart'], [[90, 0], [180, 90]]), task: true },
    ];
  }
  if (tier === 5) {
    const r = mirror(CHIRAL_BLOCKS[0], CHIRAL_BLOCKS[3], '#3d9970');
    return [
      { say: t('Here is a gray shape. One of these is the same shape, only turned.'), round: r },
      { say: t('It is this one. Turn it back, and it covers the gray one exactly.'), round: r, solved: true },
      { say: t('The others are flipped, like in a mirror. You can turn them forever, and they never fit.'), round: r, solved: true },
      { say: t('Your turn! Which one is only turned, and not flipped?'), round: mirror(CHIRAL_BLOCKS[1], CHIRAL_BLOCKS[0], '#5b8def'), task: true },
    ];
  }
  const r = round(1, ['house', 'fish', 'star']);
  return [
    { say: t('A shadow has no colors, only an outline.'), round: r },
    { say: t('The star has five sharp points, and so does this shadow.'), round: r, at: 1 },
    { say: t('Every shape fits just one shadow.'), round: r, solved: true },
    { say: t('Your turn! One shape below is picked. Tap its shadow, and then do the others.'), round: round(1, ['heart', 'rocket', 'tree']), task: true },
  ];
}

function mistake(r: ShapesRound, choice: string): Tip {
  if (r.mode === 'mirror') {
    return { say: choice === 'other' ? t('That is a different shape. Look at how many squares stick out.') : t('That one is flipped, like in a mirror. Turning alone does not get you there.') };
  }
  const [piece, shadow] = choice.split('|');
  if (piece === shadow) return { say: t('That is its shadow, but they do not point the same way yet. Turn the shape first.') };
  return { say: t('That shadow is a {b}. Where is the shadow of the {a}?', { a: nameOf(piece), b: nameOf(shadow) }) };
}

/** `piece` is the one the child has picked up. */
export function shapesHint(r: ShapesRound, step: number, used: readonly string[], piece?: ShapeKind | null): Tip {
  const last = step >= LAST_HINT;
  if (r.mode === 'mirror') {
    if (step === 1) return { say: t('Find a part that sticks out. Follow it as you turn the shape in your head.') };
    if (!last) return { say: t('Walk along the gray shape with a finger. Where you turn left, a flipped one turns right.') };
    return { say: t('This one is only turned. Tap it!') };
  }
  const done = used.map(shadowOf);
  const now = piece ?? r.pieces.find((p) => !done.includes(p.id))?.id ?? r.pieces[0].id;
  if (r.mode === 'turn') {
    if (step === 1) return { say: t('First find the shadow of the {a}. Which way does it point?', { a: nameOf(now) }) };
    if (!last) return { say: t('Tap the round arrow. Each tap turns the {a} by a quarter.', { a: nameOf(now) }) };
    return { say: t('Turn the {a} until it points like its shadow. Then tap the shadow.', { a: nameOf(now) }) };
  }
  if (step === 1) return { say: t('Look only at the outline of the {a}, not at its color.', { a: nameOf(now) }) };
  if (!last) return { say: t(OUTLINE[now]) };
  return { say: t('This is the shadow of the {a}. Tap it!', { a: nameOf(now) }) };
}

export const shapesTeacher: Teacher<ShapesRound> = {
  lesson,
  lessonFor: (tier) => (tier <= 3 ? 1 : tier),
  needed: (r) => (r.mode === 'mirror' ? r.puzzles.length : r.shadows.length),
  isRight: (r, choice, used) => {
    if (r.mode === 'mirror') return !!r.puzzles[used.length]?.choices.find((c) => c.id === choice)?.correct;
    const [piece, shadow, way] = choice.split('|');
    return isMatchingShadow(piece as ShapeKind, shadow as ShapeKind) && way === 'fits';
  },
  mistake,
  hint: shapesHint,
  onward: (r, used) =>
    r.mode === 'mirror' ? { say: t('Yes! That one was only turned. Here is the next one.') } : { say: t('The {a} fits!', { a: nameOf(shadowOf(used[used.length - 1])) }) },
  reason: (r) => ({
    say:
      r.mode === 'mirror'
        ? t('Yes! Turning keeps a shape the same. Flipping makes its mirror image.')
        : r.mode === 'turn'
          ? t('Yes! A shape stays the same shape, whichever way it points.')
          : t('Yes! Every shape has an outline of its own.'),
  }),
};
