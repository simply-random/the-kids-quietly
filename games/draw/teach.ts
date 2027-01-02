import { t, type TextKey } from '../../shared/i18n';
import { LAST_HINT, mixed, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { generateDrawRound, type DrawRound } from './engine';

/** What a finger did: finished, came down away from where the line goes on, or left the line on the way. */
export type Traced = 'done' | 'lost' | 'away';

const tip = (say: string): Tip => ({ say, voice: mixed(say) });

const example = (tier: number, key: string): DrawRound => generateDrawRound(tier, undefined, () => 0, key);

/** In a lesson, a dot shows the way at step 1. */
function lesson(tier: number): LessonStep<DrawRound>[] {
  const three = (show: string, mine: string, start: TextKey, watch: TextKey, turn: TextKey): LessonStep<DrawRound>[] => {
    const r = example(tier, show);
    return [
      { ...tip(t(start)), round: r, at: 0 },
      { ...tip(t(watch)), round: r, at: 1 },
      { ...tip(t(turn)), round: example(tier, mine), task: true },
    ];
  };
  switch (tier) {
    case 1:
      return three('hill', 'straight', 'A road goes from one picture to the other. Find where it starts.', 'Watch the ring. It goes slowly, and it stays on the road.', 'Your turn! Put your finger on the first picture, and take it along the road.');
    case 2:
      return three('square', 'down', 'The arrow shows where to start, and which way to go.', 'At a corner, stop for a moment, and then turn.', 'Your turn! Start at the arrow, and follow the line to its end.');
    case 3:
      return three('heart', 'house', 'This picture is only half done. What is it going to be?', 'The dots show the lines that are missing. Look at the other half: it looks the same.', 'Your turn! What is missing here? Follow the dots.');
    case 4:
      return three('L', 'T', 'Letters have an order too. Most start at the top.', 'Down first, and then across. Going the same way each time makes writing easy.', 'Your turn! Begin at the arrow. This letter has two lines.');
    default:
      return three('十', '二', 'Chinese characters are written one stroke at a time, always in the same order.', 'Here, the line across comes first. Then the line down.', 'Your turn! Top before bottom, and left before right.');
  }
}

const SLOW: Record<DrawRound['kind'], TextKey> = {
  road: 'Stay on the road. Go slowly where it bends.',
  shape: 'Stay on the line. Go slowly at the corners.',
  picture: 'Follow the dots. They show the missing line.',
  letter: 'Stay on the line, and do not hurry.',
  character: 'Stay on the stroke, and do not hurry.',
};

function hint(round: DrawRound, step: number): Tip {
  if (step === 1) return tip(round.trip ? t('Start at the picture that is waiting, and watch the ring.') : t('Start at the arrow, and watch the ring.'));
  if (step < LAST_HINT) return tip(t(SLOW[round.kind]));
  return tip(t('Watch the ring to the end. Then put your finger where it started, and go the same way.'));
}

function reason(round: DrawRound): Tip {
  const n = round.strokes.length;
  switch (round.kind) {
    case 'road':
      return tip(t('You got there! Going slowly kept you on the road.'));
    case 'shape':
      return tip(t('You followed the whole line, from start to end!'));
    case 'picture':
      return tip(t('Now the picture is complete. You saw what was missing!'));
    case 'letter':
      return tip(n === 1 ? t('This is {a}, made with one line.', { a: round.key }) : t('This is {a}, made with {n} lines.', { a: round.key, n }));
    case 'character':
      return tip(n === 1 ? t('This is {a}. It has one stroke.', { a: round.key }) : t('This is {a}. You wrote its {n} strokes in the right order.', { a: round.key, n }));
  }
}

export const drawTeacher: Teacher<DrawRound, Traced> = {
  lesson,
  isRight: (_, traced) => traced === 'done',
  mistake: (round, traced) => tip(traced === 'lost' ? (round.trip ? t('Put your finger on the picture that is waiting. The line goes on from there.') : t('Put your finger on the arrow. The line goes on from there.')) : t(SLOW[round.kind])),
  hint,
  reason,
};
