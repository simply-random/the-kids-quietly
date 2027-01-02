import { t, type TextKey } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { TALK_WORDS, type TalkWordId } from '../../shared/TalkPictures';
import { isRightTap, MESSAGES, STORIES, type QuestionKind, type TalkRound } from './engine';

const label = (id: TalkWordId): string => t(TALK_WORDS[id].label);

/** What is going on when a feeling or a saying fits. Story Time uses these too, so they never say "you". */
export const CUES: Partial<Record<TalkWordId, TextKey>> = {
  happy: 'Something nice is happening.',
  sad: 'Something is lost, broken, or far away.',
  angry: 'Someone is being unfair or unkind.',
  tired: 'The eyes want to close.',
  hurt: 'A part of the body is sore.',
  hungry: 'The tummy is empty.',
  thirsty: 'The mouth is dry.',
  hot: 'The body wants to cool down.',
  cold: 'The body wants to warm up.',
  scared: 'It feels safer to hide, or to hold a hand.',
  excited: 'Something so good is coming that it is hard to wait.',
  hi: 'Someone has just come.',
  bye: 'Someone is leaving.',
  sorry: 'It was an accident, and someone else minds.',
  thanks: 'Someone just did something kind.',
  help: 'It is too hard to do alone.',
  stop: 'Someone is doing something that has to end.',
  join: 'It is more fun to do this together.',
  okay: 'Someone may be hurt or sad.',
  turn: 'Someone else has it now.',
  wait: 'The others are too far ahead.',
  excuse: 'Someone is busy, or in the way.',
};

const ASKS: Record<QuestionKind, TextKey> = {
  who: '“Who” asks for a person.',
  where: '“Where” asks for a place.',
  what: '“What” asks here for something they do.',
  when: '“When” asks for a time.',
  how: '“How” asks here for a feeling.',
};
const IS: Record<QuestionKind, TextKey> = {
  who: 'That is a person.',
  where: 'That is a place.',
  what: 'That is something they do.',
  when: 'That is a time.',
  how: 'That is a feeling.',
};
const kindOf = (round: TalkRound, id: TalkWordId): QuestionKind => {
  const story = STORIES.find((s) => t(s.text) === round.scene)!;
  return (Object.keys(ASKS) as QuestionKind[]).find((k) => story[k] === id)!;
};

const ask = (tier: number, mode: TalkRound['mode'], scene: TextKey | undefined, choices: TalkWordId[], answer: readonly TalkWordId[], key: string = answer[0]): TalkRound => ({
  tier, mode, key, scene: scene && t(scene), prompt: '', choices, answer, spokenPrompt: '', spokenAnswer: '',
});

function lesson(tier: number): LessonStep<TalkRound>[] {
  const both = (scene: TextKey, say: string) => `${t(scene)} ${say}`;
  switch (tier) {
    case 1: {
      const r = ask(1, 'find', undefined, ['sun', 'ball', 'cat'], ['ball']);
      return [
        { say: t('Every picture here is a word. This word is “{word}”.', { word: label('ball') }), round: r },
        { say: t('Here is “{word}”. Point at it and say it too.', { word: label('ball') }), round: r, solved: true },
        { say: t('Your turn! Listen: “{word}”. Which picture is it?', { word: label('bird') }), round: ask(1, 'find', undefined, ['bird', 'hat', 'car'], ['bird']), task: true },
      ];
    }
    case 2: {
      const scene = 'You lost your favorite toy.';
      const r = ask(2, 'feel', scene, ['happy', 'sad', 'hungry'], ['sad']);
      const mine = 'You did not eat breakfast and want some food.';
      return [
        { say: both(scene, t('What does that feel like?')), round: r },
        { say: t('That feels sad. All feelings are fine, and it helps to tell someone.'), round: r, solved: true },
        { say: both(mine, t('Your turn! How might you feel?')), round: ask(2, 'feel', mine, ['cold', 'hungry', 'angry'], ['hungry']), task: true },
      ];
    }
    case 3: {
      const scene = 'You cannot open your lunch box.';
      const r = ask(3, 'say', scene, ['bye', 'sorry', 'help'], ['help']);
      const mine = 'Grandma gives you a present.';
      return [
        { say: both(scene, t('What could you do?')), round: r },
        { say: t('You can ask someone: “{word}”. Then they know what you need.', { word: label('help') }), round: r, solved: true },
        { say: both(mine, t('Your turn! What could you say?')), round: ask(3, 'say', mine, ['thanks', 'stop', 'wait'], ['thanks']), task: true },
      ];
    }
    case 4: {
      const r = ask(4, 'build', 'Say that you want water.', ['water', 'you', 'me', 'swim', 'want'], ['me', 'want', 'water'], 'want');
      return [
        { say: t('You can put pictures together to say something. First: who is it about?'), round: r },
        { say: t('It is about you, so start with “{word}”.', { word: label('me') }), round: r, at: 1 },
        { say: t('Then say the rest in order: “{sentence}”', { sentence: t('I want water.') }), round: r, solved: true },
        { say: t('Your turn! Who is it about? And how do they feel?'), round: ask(4, 'build', 'Say that your friend is sad.', ['sad', 'friend', 'me', 'run'], ['friend', 'sad'], 'feel'), task: true },
      ];
    }
    default: {
      const r = ask(5, 'answer', 'It is night. Grandma is reading at home. She is cold.', ['home', 'grandma', 'night', 'read'], ['grandma'], 'who');
      const where = { ...r, key: 'where', answer: ['home'] as const };
      return [
        { say: t('Everything here is in the story. The question word tells you which one to pick.'), round: r },
        { say: t('“Who is in the story?” “Who” asks for a person, so it is Grandma.'), round: r, solved: true },
        { say: t('“Where is she?” “Where” asks for a place, so it is home.'), round: where, solved: true },
        { say: t('Your turn! When does it happen? “When” asks for a time.'), round: ask(5, 'answer', 'It is summer. Dad is swimming at the beach. He is happy.', ['dad', 'beach', 'summer', 'happy'], ['summer'], 'when'), task: true },
      ];
    }
  }
}

function mistake(round: TalkRound, id: TalkWordId, used: readonly TalkWordId[]): Tip {
  const word = label(id);
  switch (round.mode) {
    case 'find':
      return { say: t('That one is “{b}”. Where is “{a}”?', { a: label(round.answer[0]), b: word }) };
    case 'feel':
      return { say: t('“{b}” is for another time. What just happened here? How might you feel?', { b: word }) };
    case 'say':
      return { say: t('“{b}” is for another time. What just happened here? What could you say?', { b: word }) };
    case 'build':
      if (round.answer.slice(used.length).includes(id)) return { say: t('“{b}” comes later. What comes before it?', { b: word }) };
      if (id === 'me' || id === 'you') return { say: id === 'me' ? t('“I” is for yourself. Who is this about?') : t('“You” is for the person you are talking to. Who is this about?') };
      return { say: t('“{b}” is not in this message. Read once more what to say.', { b: word }) };
    case 'answer':
      return { say: `${t(IS[kindOf(round, id)])} ${t(ASKS[round.key as QuestionKind])}` };
  }
}

const sentenceOf = (round: TalkRound): string => {
  const message = MESSAGES.find((m) => m.words.join() === round.answer.join());
  return message ? t(message.sentence) : round.answer.map(label).join(' ');
};

function hint(round: TalkRound, step: number, used: readonly TalkWordId[]): Tip {
  const last = step >= LAST_HINT;
  const next = round.answer[used.length];
  const word = label(next);
  switch (round.mode) {
    case 'find':
      if (step === 1) return { say: t('Listen once more: “{a}”. Say it too.', { a: word }) };
      if (!last) return { say: t('Point at each picture and say what it is. Which one is “{a}”?', { a: word }) };
      return { say: t('This is “{a}”. Tap it!', { a: word }) };
    case 'feel':
    case 'say':
      if (step === 1) return { say: round.mode === 'feel' ? t('Imagine it happens to you. What does your face look like?') : t('Imagine you are there. What do you want the other person to know?') };
      if (!last) return { say: round.mode === 'feel' ? t('{cue} How might you feel?', { cue: t(CUES[next]!) }) : t('{cue} What could you say?', { cue: t(CUES[next]!) }) };
      return { say: t('“{a}” fits here. Tap it!', { a: word }) };
    case 'build':
      if (step === 1) return { say: used.length === 0 ? t('Start with who it is about.') : t('Say it out loud, and stop at the next word. What is it?') };
      if (!last) return { say: t('The whole message is: “{sentence}”', { sentence: sentenceOf(round) }) };
      return { say: t('Next comes “{a}”. Tap it!', { a: word }) };
    case 'answer':
      if (step === 1) return { say: t('Look at the question word. What kind of answer does it want?') };
      if (!last) return { say: t(ASKS[round.key as QuestionKind]) };
      return { say: `${t(ASKS[round.key as QuestionKind])} ${t('It is “{a}”. Tap it!', { a: word })}` };
  }
}

function reason(round: TalkRound): Tip {
  const word = label(round.answer[0]);
  switch (round.mode) {
    case 'find':
      return { say: t('Yes! This is “{a}”.', { a: word }) };
    case 'feel':
    case 'say':
      return { say: t('Yes! “{a}”. {cue}', { a: word, cue: t(CUES[round.answer[0]]!) }) };
    case 'build':
      return { say: t('You said it: “{sentence}”', { sentence: sentenceOf(round) }) };
    case 'answer':
      return { say: t('Yes! {asks} It is “{a}”.', { asks: t(ASKS[round.key as QuestionKind]), a: word }) };
  }
}

export const talkTeacher: Teacher<TalkRound, TalkWordId> = {
  lesson,
  needed: (round) => round.answer.length,
  isRight: (round, id, used) => isRightTap(round, used.length, id),
  mistake,
  hint,
  reason,
};
