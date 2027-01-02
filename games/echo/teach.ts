import { t } from '../../shared/i18n';
import { LAST_HINT, type Teacher } from '../../shared/teaching';
import type { EchoRound } from './engine';

const tune = (...sequence: number[]): EchoRound => ({ tier: 1, barCount: 4, sequence });

/** A choice is a bar, counted from the longest. Every level uses the same lesson: only the tunes get longer. */
export const echoTeacher: Teacher<EchoRound, number> = {
  lesson: () => [
    { say: t('Long bars sound low. Listen!'), round: tune(0, 0) },
    { say: t('Short bars sound high. Listen!'), round: tune(3, 3) },
    { say: t('A tune goes up and down. Hum it in your head while you listen.'), round: tune(0, 3) },
    { say: t('Your turn! Play it back: first a low note, and then a high one.'), round: tune(0, 3), task: true },
  ],
  lessonFor: () => 1,
  needed: (round) => round.sequence.length,
  isRight: (round, bar, used) => round.sequence[used.length] === bar,
  mistake: (round, bar, used) => ({
    say: round.sequence[used.length] > bar ? t('The tune goes higher there. Higher notes have shorter bars.') : t('The tune goes lower there. Lower notes have longer bars.'),
  }),
  hint: (round, step) => {
    if (step === 1) return { say: t('Close your eyes and listen. Hum the {n} notes before you play.', { n: round.sequence.length }) };
    if (step < LAST_HINT) return { say: t('Watch the bars light up. Does the next one go up, down, or stay?') };
    return { say: t('This bar comes next. Tap it!') };
  },
  reason: (round) => ({ say: t('You played all {n} notes! You listened first, and then you played.', { n: round.sequence.length }) }),
};
