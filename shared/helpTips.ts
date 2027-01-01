import type { TextKey } from './i18n';
import type { GameId } from './stages';

export interface HelpTip {
  /** One thing to say. */
  say: TextKey;
  /** One thing to try away from the screen. */
  try: TextKey;
}

/** For grown-ups: how to help with each level, in order. Games are added here as they get lessons. */
export const HELP_TIPS: Partial<Record<GameId, readonly HelpTip[]>> = {
  clock: [
    {
      say: '“Where does the short hand point on this one? And on that one?”',
      try: 'Draw two clocks on paper that look the same, and one that does not. Ask which one is different.',
    },
    {
      say: '“The short hand is the slow one. It tells us the hour.”',
      try: 'Find a clock with hands at home, and point to the short hand together at breakfast and at bedtime.',
    },
    {
      say: '“The long hand is at the top, so it is exactly 7 o’clock.”',
      try: 'Pick one thing that happens on the hour, such as dinner, and look at the clock together when it starts.',
    },
    {
      say: '“The long hand went halfway round, so half the hour is gone.”',
      try: 'Cut a paper circle into four quarters, and lay them on a clock one at a time.',
    },
    {
      say: '“Count by fives with me as I go round the numbers.”',
      try: 'Count by fives on the stairs or while clapping, up to 60. Then do the same round a clock.',
    },
    {
      say: '“Count by fives first. How many small marks are left?”',
      try: 'Guess how long a minute is with eyes closed, then check it on a clock.',
    },
    {
      say: '“How long until the next hour? And how much is left after that?”',
      try: 'Before you go out, ask: if we leave in 25 minutes, what will the clock say?',
    },
  ],
};
