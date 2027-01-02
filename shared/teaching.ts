import { ENGLISH, MANDARIN, type Speech } from './audio';
import { getLang } from './i18n';

/** Something to say about a round: a mistake, a hint or a reason. */
export interface Tip {
  say: string;
  /** How it is read aloud, where one voice cannot read it all. */
  voice?: Speech;
  /** Brings out the help in the picture. Left out, it shows from the second hint on. */
  show?: boolean;
}

/** One step of a lesson: an example to look at or, as the last step, one to do. */
export interface LessonStep<R> extends Tip {
  round: R;
  /** Shows the example with its answer. */
  solved?: boolean;
  /** How far along the example is, in games that are filled in bit by bit. */
  at?: number;
  /** The child does this one. */
  task?: boolean;
}

/** How a game teaches. `used` is what has been chosen rightly so far, in rounds that take several choices. */
export interface Teacher<R, C = string> {
  /** Two or more steps to watch, then one to do. */
  lesson: (tier: number) => LessonStep<R>[];
  /** The level whose lesson this one shares, when it teaches nothing new. */
  lessonFor?: (tier: number) => number;
  isRight: (round: R, choice: C, used: readonly C[]) => boolean;
  /** How many right choices finish the round. One, if left out. */
  needed?: (round: R) => number;
  /** What the choice got wrong and where to look, without giving the answer. */
  mistake: (round: R, choice: C, used: readonly C[]) => Tip;
  /** 1 is where to look, 2 how to work it out, and LAST_HINT the answer. */
  hint: (round: R, step: number, used: readonly C[]) => Tip;
  /** Why the answer is right. */
  reason: (round: R, used: readonly C[]) => Tip;
  /** Said after a right choice that does not finish the round yet. */
  onward?: (round: R, used: readonly C[]) => Tip | undefined;
}

export const LAST_HINT = 3;

/** English words in Chinese sentences, and the other way round, each to be read by its own voice. */
export function mixed(say: string): Speech {
  const chinese = getLang() === 'zh';
  const parts = say.split(chinese ? /([a-z][a-z'’ -]*)/i : /([\u3400-\u9fff]+(?:[，、。！？\s]*[\u3400-\u9fff]+)*)/);
  return parts
    .map((text, i) => ({ text, lang: chinese === (i % 2 === 0) ? MANDARIN : ENGLISH }))
    .filter(({ text }) => /[a-z\d\u3400-\u9fff]/i.test(text));
}
