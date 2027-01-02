import { t } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { TALK_WORDS, type TalkWordId } from '../../shared/TalkPictures';
import { CUES } from '../talk/teach';
import { generateStoryRound, isRightChoice, pageText, type StoryRound } from './engine';
import { storyOf, type StoryId } from './stories';

const label = (id: string): string => t(TALK_WORDS[id as TalkWordId].label);
const cue = (id: string): string => t(CUES[id as TalkWordId]!);
const nameIn = (round: StoryRound): string => t(storyOf(round.key)[round.mode === 'feel' ? 'feel' : 'say']!.who);
/** Which page a picture is, and of which story. */
const pageOf = (id: string) => ({ story: id.slice(0, -1) as StoryId, page: Number(id.slice(-1)) });

/** The same round every time: a lesson has to fit its words. */
function example(tier: number, story: StoryId): StoryRound {
  let seed = 7;
  return generateStoryRound(tier, undefined, () => (seed = (seed * 16807) % 2147483647) / 2147483647, story);
}
/** `at` is the step of the round on screen: a page, or the question. */
const askAt = (round: StoryRound): number => round.steps.findIndex((s) => s.kind === 'ask');

function lesson(tier: number): LessonStep<StoryRound>[] {
  const show = (round: StoryRound, at: number, say: string, more: Partial<LessonStep<StoryRound>> = {}): LessonStep<StoryRound> => ({ say, round, at, ...more });
  const read = (round: StoryRound, at: number) => show(round, at, pageText(round.key, (round.steps[at] as { page: number }).page));
  const task = (round: StoryRound, say: string) => show(round, askAt(round), say, { task: true });
  switch (tier) {
    case 1: {
      const r = example(1, 'knee');
      const mine = example(1, 'picnic');
      return [
        read(r, 0),
        show(r, askAt(r), t('{page} Look at his face. How does he feel?', { page: pageText('knee', 1) })),
        show(r, askAt(r), t('A scraped knee is sore. He feels hurt.'), { solved: true }),
        task(mine, t('Your turn! {page} How does Mia feel?', { page: pageText('picnic', 1) })),
      ];
    }
    case 2: {
      const r = example(2, 'swing');
      const mine = example(2, 'tower');
      return [
        show(r, askAt(r), pageText('swing', 0)),
        show(r, askAt(r), t('What could Mia say, so that Leo knows what she wants?')),
        show(r, askAt(r), t('She can ask: “{word}” Kind words help.', { word: label('turn') }), { solved: true }),
        task(mine, t('Your turn! {page} What could Leo say?', { page: pageText('tower', 1) })),
      ];
    }
    case 3: {
      const r = example(3, 'rain');
      return [
        read(r, 0),
        show(r, 1, pageText('rain', 1)),
        show(r, 1, t('What would help her now? An umbrella! So that could come next.'), { solved: true }),
        task(example(3, 'knee'), t('Your turn! {page} What happens next?', { page: pageText('knee', 1) })),
      ];
    }
    case 4: {
      const r = example(4, 'birthday');
      return [
        show(r, 0, t('These pictures are mixed up. Look for the one where it all starts.')),
        { ...show(r, 0, t('First the cake is baked. What can happen after that?')), at: 1 },
        show(r, 0, t('First, next, then, and last. Now it is a story.'), { solved: true }),
        task(example(4, 'knee'), t('Your turn! What has to happen first?')),
      ];
    }
    default: {
      const r = example(5, 'tower');
      return [
        show(r, askAt(r), t('“Why” asks for the reason: what made it happen?')),
        show(r, askAt(r), t('The tower fell in the second picture. What happened just before?')),
        show(r, askAt(r), t('Leo bumped into it. The tower fell because of that.'), { solved: true }),
        task(example(5, 'puppy'), t('Your turn! Why did Leo wash Pip? Look at the picture before it.')),
      ];
    }
  }
}

function mistake(round: StoryRound, id: string): Tip {
  switch (round.mode) {
    case 'feel':
      return { say: t('Not “{b}”. What just happened? How does {name} feel?', { b: label(id), name: nameIn(round) }) };
    case 'say':
      return { say: t('“{b}” is for another time. What could {name} say now?', { b: label(id), name: nameIn(round) }) };
    case 'next':
      return { say: t('That belongs to another story. Who is in this one, and what just happened?') };
    case 'order':
      return { say: t('Something else has to happen before that one.') };
    case 'why':
      return { say: t('That did not happen in this story. Look at the pictures again.') };
  }
}

function hint(round: StoryRound, step: number, used: readonly string[]): Tip {
  const last = step >= LAST_HINT;
  const next = round.answer[used.length];
  switch (round.mode) {
    case 'feel':
    case 'say': {
      const name = nameIn(round);
      if (step === 1) return { say: round.mode === 'feel' ? t('Look at {name}. What just happened?', { name }) : t('What does {name} want the other one to know?', { name }) };
      if (!last) return { say: cue(next) };
      return { say: t('“{a}” fits here. Tap it!', { a: label(next) }) };
    }
    case 'next':
      if (step === 1) return { say: t('What went wrong, or what is about to happen? What would you do now?') };
      if (!last) return { say: t('Look for a picture with the same people, and with something that goes on from here.') };
      return { say: t('This comes next. Tap it!') };
    case 'order':
      if (step === 1) return { say: used.length === 0 ? t('Look for the picture where nothing has happened yet.') : t('Look at the last picture you placed. What happens right after it?') };
      if (!last) return { say: t('Look for this: {page}', { page: pageText(round.key, pageOf(next).page) }) };
      return { say: t('This comes next. Tap it!') };
    case 'why':
      if (step === 1) return { say: t('Find the picture where it happens. What do you see just before that?') };
      if (!last) return { say: t('Try each answer: “It happened because…” Which one did you see in the pictures?') };
      return { say: t('{answer} That is why. Tap it!', { answer: t(storyOf(round.key).why.answer) }) };
  }
}

function reason(round: StoryRound): Tip {
  switch (round.mode) {
    case 'feel':
    case 'say':
      return { say: t('Yes! “{a}”. {cue}', { a: label(round.answer[0]), cue: cue(round.answer[0]) }) };
    case 'next':
      return { say: t('Yes! One thing leads to the next.') };
    case 'order':
      return { say: t('Yes! First, next, then, and last. That is the whole story.') };
    case 'why':
      return { say: t('Yes! {answer} That is why.', { answer: t(storyOf(round.key).why.answer) }) };
  }
}

export const storyTeacher: Teacher<StoryRound> = {
  lesson,
  needed: (round) => round.answer.length,
  isRight: (round, id, used) => isRightChoice(round, used.length, id),
  mistake,
  hint,
  // While putting pictures in order, each one is told as it lands.
  onward: (round, used) => ({ say: pageText(round.key, used.length - 1) }),
  reason,
};
