import { MANDARIN, type Speech } from '../../shared/audio';
import { t, type TextKey } from '../../shared/i18n';
import { LAST_HINT, mixed, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { BUILD_WORDS, isRightTap, MATCH_WORDS, PICTURE_WORDS, tapsNeeded, TONE_GROUPS, type ChineseRound } from './engine';

const tip = (say: string): Tip => ({ say, voice: mixed(say) });
/** Says a sentence, and then something in Chinese that is heard but not shown. */
const withSound = (say: string, sound: string): Tip => ({ say, voice: [...(mixed(say) as Exclude<Speech, string>), { text: sound, lang: MANDARIN }] });

/** What to see in a character. Most began as drawings. */
export const LOOKS: Record<string, TextKey> = {
  日: 'It is a round sun, drawn with straight lines.',
  月: 'It is a thin moon, standing up.',
  山: 'It has three peaks, and the middle one is the highest.',
  水: 'A stream runs down the middle, and water splashes on both sides.',
  火: 'It is a flame, with a spark on each side.',
  人: 'It is someone walking on two legs.',
  口: 'It is a wide open mouth.',
  手: 'The lines across are the fingers of a hand.',
  门: 'It is a frame that you can walk through.',
  木: 'It is a tree: a trunk, branches, and roots.',
  雨: 'Drops are falling from a cloud.',
  鱼: 'The head is at the top, and the body is in the middle.',
  牛: 'It is a head with a horn sticking out.',
  云: 'Lines float on top, and a curl hangs below.',
  鸟: 'The small dot inside is an eye.',
  心: 'It is a curved line with little drops around it.',
  田: 'It is land, cut into four pieces.',
  羊: 'Two horns stick up at the top.',
  耳: 'It is long, like the side of a head with an ear.',
  车: 'The long line down the middle is an axle for the wheels.',
  马: 'It has a long back and a tail that swings.',
  目: 'It is an eye, turned on its side.',
  米: 'Small grains lie all around a cross.',
  虫: 'It has a head and a curled tail.',
  伞: 'There is a roof on top, and a handle below.',
  竹: 'Two thin stems stand side by side, with leaves.',
  瓜: 'Something round hangs from a stem.',
  兔: 'The ears are at the top, and the dot is a short tail.',
  树: 'The left part means wood.',
  花: 'The top part means grass.',
  熊: 'The four dots at the bottom are paws.',
  猫: 'The left part is for animals with paws.',
  书: 'A long line goes down through the pages.',
  球: 'The left part once meant a round, smooth stone.',
  船: 'The left part is a small boat.',
  灯: 'The left part means fire, which gives light.',
  鼓: 'The right part is a hand holding a stick.',
  蛋: 'The bottom part is a small creature.',
};

/** Words where the parts tell what the whole means. */
const MAKES: Record<string, TextKey> = {
  火车: 'Fire and car: the first trains ran on fire.',
  火车站: 'Fire, car, and stop: where the trains stop.',
  飞机: 'Fly and machine: a machine that flies.',
  手机: 'Hand and machine: a machine for your hand.',
  电脑: 'Electric and brain: a brain that runs on electricity.',
  电视: 'Electric and look: something electric to look at.',
  电影: 'Electric and shadow: shadows that move on a wall.',
  雨伞: 'Rain and umbrella.',
  水果: 'Water and fruit: fruit full of juice.',
  牛奶: 'Cow and milk: milk from a cow.',
  生日: 'Born and day: the day you were born.',
  书包: 'Book and bag: a bag for books.',
  地图: 'Ground and picture: a picture of the ground.',
  冰箱: 'Ice and box: a box as cold as ice.',
  大象: 'Big and elephant: elephants are big.',
  熊猫: 'Bear and cat: a bear with a face like a cat.',
  雪人: 'Snow and person: a person made of snow.',
  图书馆: 'Pictures, books, and building: a building for books.',
};

const MARKS = ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'];
/** 1 to 4, from the mark over the pinyin. */
export const toneOf = (pinyin: string): number => MARKS.findIndex((m) => [...m].some((c) => pinyin.includes(c))) + 1;
const TONES: readonly TextKey[] = [
  'The voice stays high and flat.',
  'The voice goes up, as if you ask something.',
  'The voice goes down, and then up again.',
  'The voice drops fast, like a firm “no”.',
];
const TONE_WORDS = TONE_GROUPS.flat();
const toneTip = (pinyin: string): string => t(TONES[toneOf(pinyin) - 1]);

const ask = (tier: number, mode: ChineseRound['mode'], word: string, choices: string[]): ChineseRound => {
  const known = [...(tier === 2 ? MATCH_WORDS : []), ...PICTURE_WORDS].find((w) => w.word === word);
  const pinyin = (known ?? TONE_WORDS.find((w) => w.word === word) ?? BUILD_WORDS.find((w) => w.word === word))!.pinyin;
  return { tier, mode, key: word, pinyin, picture: known?.picture, clue: mode === 'build' ? BUILD_WORDS.find((w) => w.word === word)?.clue : undefined, choices, spokenPrompt: word, textPrompt: '' };
};

function lesson(tier: number): LessonStep<ChineseRound>[] {
  const step = (round: ChineseRound, say: string, more: Partial<LessonStep<ChineseRound>> = {}): LessonStep<ChineseRound> => ({ ...tip(say), round, ...more });
  const heard = (round: ChineseRound, say: string, more: Partial<LessonStep<ChineseRound>> = {}): LessonStep<ChineseRound> => ({ ...withSound(say, round.key), round, ...more });
  switch (tier) {
    case 1: {
      const cat = ask(1, 'find', '猫', ['鱼', '猫', '花']);
      const fish = ask(1, 'find', '鱼', ['鱼', '猫', '花']);
      return [
        heard(cat, t('Listen to the Chinese word, and say it too.')),
        heard(cat, t('It is the word for this one.'), { solved: true }),
        heard(fish, t('And this is the word for the fish. Say it too.'), { solved: true }),
        heard(ask(1, 'find', '猫', ['花', '鱼', '猫']), t('Your turn! Which picture is it?'), { task: true }),
      ];
    }
    case 2: {
      const r = ask(2, 'match', '山', ['口', '山']);
      return [
        heard(r, t('Long ago, people drew small pictures to write. This one is a mountain.')),
        step(r, t(LOOKS['山'])),
        step(r, t('Here is the same one again.'), { solved: true }),
        heard(ask(2, 'match', '月', ['月', '火']), t('Your turn! Look at the lines, and find the same one.'), { task: true }),
      ];
    }
    case 3: {
      const r = ask(3, 'read', '雨', ['门', '雨', '心']);
      return [
        heard(r, t('First say what the picture is called in Chinese.')),
        step(r, t('Now look for something in the character that fits the picture.')),
        step(r, t(LOOKS['雨']), { solved: true }),
        heard(ask(3, 'read', '山', ['山', '鱼', '书']), t('Your turn! Look for three peaks.'), { task: true }),
      ];
    }
    case 4: {
      const tone = (word: string, choices: string[]) => ask(4, 'tone', word, choices);
      const group = ['妈', '马', '花', '画'];
      return [
        heard(tone('妈', group), t('The mark over the letters shows how the voice moves. Flat: it stays high.'), { solved: true }),
        heard(tone('马', group), t('This mark goes down and up, and so does the voice. It is another word now!'), { solved: true }),
        heard(tone('鱼', ['鱼', '雨', '书', '树']), t('This mark goes up, as if you ask something.'), { solved: true }),
        heard(tone('画', group), t('This mark drops, and the voice drops fast.'), { solved: true }),
        heard(tone('花', group), t('Your turn! Listen, and look at the mark. Which one is it?'), { task: true }),
      ];
    }
    default: {
      const r = ask(5, 'build', '火车', ['车', '人', '火', '奶']);
      return [
        heard(r, t('Chinese words are often made of two characters. Each has its own sound.')),
        step(r, t('The first one means fire.'), { at: 1 }),
        step(r, t('The second one means car. The first trains ran on fire!'), { solved: true }),
        heard(ask(5, 'build', '雪人', ['人', '火', '雪', '果']), t('Your turn! First snow, and then a person. What does it make?'), { task: true }),
      ];
    }
  }
}

function mistake(round: ChineseRound, index: number, used: readonly number[]): Tip {
  const chosen = round.choices[index];
  switch (round.mode) {
    case 'find':
      return withSound(t('That one is {b}. Listen again.', { b: chosen }), round.key);
    case 'match':
      return tip(t('That is {b}. Put the two side by side: which lines are different?', { b: chosen }));
    case 'read':
      return tip(t('That is {b}. It does not go with this picture.', { b: chosen }));
    case 'tone': {
      const group = TONE_GROUPS.find((g) => g.some((w) => w.word === round.key))!;
      const same = group.find((w) => w.word === chosen);
      return withSound(same ? t('Close! But for {b}: {tone} Listen again.', { b: chosen, tone: toneTip(same.pinyin) }) : t('{b} sounds quite different. Listen again.', { b: chosen }), round.key);
    }
    case 'build':
      return tip(
        round.key.slice(used.length).includes(chosen)
          ? t('{b} is in the word, but it comes later.', { b: chosen })
          : t('{b} is not in this word. Say the word slowly.', { b: chosen }),
      );
  }
}

function hint(round: ChineseRound, step: number, used: readonly number[]): Tip {
  const { key, mode } = round;
  const last = step >= LAST_HINT;
  switch (mode) {
    case 'find':
      if (step === 1) return withSound(t('Listen once more, and say it too.'), `${key}，${key}`);
      if (!last) return tip(t('Say what you see in each picture, in Chinese if you can. Which one did you hear?'));
      return tip(t('This is {a}. Tap it!', { a: key }));
    case 'match':
      if (step === 1) return tip(t('Look at the big character. What does it look like?'));
      if (!last) return tip(t(LOOKS[key]));
      return tip(t('This is {a}. Tap it!', { a: key }));
    case 'read':
      if (step === 1) return tip(t('What is in the picture? Look for a character that looks a bit like it.'));
      if (!last) return tip(t(LOOKS[key]));
      return tip(t('This is {a}. Tap it!', { a: key }));
    case 'tone':
      if (step === 1) return withSound(t('Listen to how the voice moves. The mark over the letters shows it.'), key);
      if (!last) return withSound(toneTip(round.pinyin), TONE_WORDS.find((w) => w.word === key)!.context);
      return tip(t('This is {a}. Tap it!', { a: key }));
    case 'build': {
      const next = key[used.length];
      if (step === 1) return withSound(t('Say the word slowly. Each sound is one character.'), key);
      if (!last) return withSound(t('Listen: the next character sounds like this.'), next);
      return tip(t('Next comes {a}. Tap it!', { a: next }));
    }
  }
}

function reason(round: ChineseRound): Tip {
  const { key } = round;
  switch (round.mode) {
    case 'find':
      return tip(t('Yes! This is {a}. Say it too!', { a: key }));
    case 'match':
    case 'read':
      return tip(t('Yes! This is {a}. {look}', { a: key, look: t(LOOKS[key]) }));
    case 'tone':
      return tip(t('Yes! This is {a}. {look}', { a: key, look: toneTip(round.pinyin) }));
    case 'build':
      return tip(key in MAKES ? t('Yes! {word}. {look}', { word: key, look: t(MAKES[key]) }) : t('Yes! {word}. {n} characters make one word.', { word: key, n: key.length }));
  }
}

export const chineseTeacher: Teacher<ChineseRound, number> = {
  lesson,
  needed: tapsNeeded,
  isRight: (round, index, used) => !used.includes(index) && isRightTap(round, used.length, round.choices[index]),
  mistake,
  hint,
  reason,
};
