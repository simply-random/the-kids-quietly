import { t } from '../../shared/i18n';
import { LAST_HINT, mixed, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { isNextLetter, lettersNeeded, PICTURE_WORDS, pictureOf, type LettersRound } from './engine';
import type { Scene } from './reading';

/** The words being learned stay English in every language. */
const tip = (say: string): Tip => ({ say, voice: mixed(say) });

/** A word that starts with the usual sound of its letter, to compare with. Never one that can be an answer. */
const STARTS_LIKE: Record<string, string> = {
  b: 'bed', c: 'cow', d: 'dog', e: 'elbow', f: 'fan', h: 'hand', k: 'king', l: 'leg', m: 'milk', r: 'red', s: 'sock', t: 'toe', w: 'web',
};
/** Letters that are written but not said, by their place in the word. */
const SILENT: Record<string, number> = { island: 1, knight: 0, castle: 3, autumn: 5, honest: 0, scissors: 1 };
const VOWELS = 'aeiou';

/** The part that gives a longer word its meaning. */
const PARTS: Record<string, [part: string, meaning: string]> = {
  unhappy: ['un-', 'not'],
  unkind: ['un-', 'not'],
  kindness: ['-ness', 'being'],
  reread: ['re-', 'again'],
  rebuild: ['re-', 'again'],
  careful: ['-ful', 'full of'],
  colorful: ['-ful', 'full of'],
  fearless: ['-less', 'without'],
  hopeless: ['-less', 'without'],
  teacher: ['-er', 'a person who'],
  misspell: ['mis-', 'wrongly'],
  preheat: ['pre-', 'before'],
  prepay: ['pre-', 'before'],
  washable: ['-able', 'able to be'],
  quietly: ['-ly', 'in this way'],
  tallest: ['-est', 'more than all the others'],
  braver: ['-er', 'more'],
  impossible: ['im-', 'not'],
  invisible: ['in-', 'not'],
  disagree: ['dis-', 'not'],
  overcook: ['over-', 'too much'],
  tricycle: ['tri-', 'three'],
  semicircle: ['semi-', 'half'],
};
export const partOf = (word: string) => PARTS[word];

const ask = (tier: number, mode: LettersRound['mode'], answer: string, tiles: string[], more: Partial<LettersRound> = {}): LettersRound => ({
  tier, mode, answer, tiles, key: answer, spokenPrompt: '', textPrompt: '', ...more,
});

function lesson(tier: number): LessonStep<LettersRound>[] {
  const step = (round: LettersRound, say: string, more: Partial<LessonStep<LettersRound>> = {}): LessonStep<LettersRound> => ({ ...tip(say), round, ...more });
  const word = (tierNo: number, mode: 'first' | 'build', answer: string, tiles: string) => ask(tierNo, mode, answer, [...tiles], { picture: pictureOf(answer) });
  switch (tier) {
    case 1: {
      const r = ask(1, 'match', 'A', ['S', 'A', 'B'], { shown: 'A' });
      return [
        step(r, t('This is the letter {a}. It has two long legs, and a line across.', { a: 'A' })),
        step(r, t('Look for the same legs and the same line. Here it is!'), { solved: true }),
        step(ask(1, 'match', 'O', ['O', 'T', 'E'], { shown: 'O' }), t('Your turn! This letter is round all the way. Find it again.'), { task: true }),
      ];
    }
    case 2: {
      const r = ask(2, 'case', 's', ['m', 's', 't'], { shown: 'S' });
      return [
        step(r, t('Every letter has a big shape and a small one. This is big {a}.', { a: 'S' })),
        step(r, t('Small {a} looks just the same, only smaller.', { a: 'S' }), { solved: true }),
        step(ask(2, 'case', 'a', ['k', 'o', 'a'], { shown: 'A' }), t('Some look quite different. This is big {a}, and here is small {a}.', { a: 'A' }), { solved: true }),
        step(ask(2, 'case', 'b', ['b', 's', 'x'], { shown: 'B' }), t('Your turn! Big {a} has two bumps. The small one has only one.', { a: 'B' }), { task: true }),
      ];
    }
    case 3: {
      const r = word(3, 'first', 'sun', 'msb');
      return [
        step(r, t('Say the word slowly: {word}. What sound comes first?', { word: 'sun' })),
        step(r, t('It is the sound of a snake. The letter {a} makes that sound.', { a: 's' }), { solved: true }),
        step(word(3, 'first', 'moon', 'mtf'), t('Your turn! Say {word} slowly. Your lips close at the start.', { word: 'moon' }), { task: true }),
      ];
    }
    case 4: {
      const r = ask(4, 'rhyme', 'cat', ['sun', 'cat', 'boat'], { shown: 'bat' });
      return [
        step(r, t('Words rhyme when they end with the same sound.')),
        step(r, t('{a} and {b}: the start is different, and the end sounds the same. They rhyme!', { a: 'bat', b: 'cat' }), { solved: true }),
        step(r, t('{a} and {b} do not rhyme. Say them, and listen to the end.', { a: 'bat', b: 'sun' }), { solved: true }),
        step(ask(4, 'rhyme', 'cake', ['cake', 'fish', 'bell'], { shown: 'lake' }), t('Your turn! Which picture ends like {word}?', { word: 'lake' }), { task: true }),
      ];
    }
    case 5: {
      const r = ask(5, 'read', 'hat', ['cup', 'hat', 'bus'], { shown: 'hat' });
      return [
        step(r, t('Each letter has a sound. Say the sounds from left to right.')),
        step(r, t('Say them again, faster and faster, until you hear a word: {word}!', { word: 'hat' }), { solved: true }),
        step(ask(5, 'read', 'bus', ['fish', 'egg', 'bus'], { shown: 'bus' }), t('Your turn! Say the sounds one by one, and then all together.'), { task: true }),
      ];
    }
    case 6: {
      const r = word(6, 'build', 'cat', 'tcoa');
      return [
        step(r, t('To write a word, say it slowly and listen: {word}.', { word: 'cat' })),
        step(r, t('The first sound is {a}. Write that first.', { a: 'c' }), { at: 1 }),
        step(r, t('Then listen for the next sound, and the next, to the end of the word.'), { solved: true }),
        step(word(6, 'build', 'bus', 'susb'.slice(1) + 'k'), t('Your turn! Build {word}, one sound at a time.', { word: 'bus' }), { task: true }),
      ];
    }
    case 7: {
      const at = (who: 'fox' | 'owl', where: 'on' | 'under', what: 'house' | 'bus'): Scene => ({ id: `${who}-${where}-${what}`, animal: { set: 'animal', id: who }, thing: { set: 'item', id: what }, where, count: 1 });
      const scenes = [at('owl', 'on', 'house'), at('fox', 'on', 'house'), at('fox', 'under', 'house')];
      const r = ask(7, 'sentence', scenes[1].id, scenes.map((s) => s.id), { scenes, shown: 'The fox is on the house.' });
      const mine = [at('owl', 'under', 'bus'), at('owl', 'on', 'bus'), at('fox', 'under', 'bus')];
      return [
        step(r, t('Read one word at a time. First find out who it is about: a {word}.', { word: 'fox' })),
        step(r, t('Then read what it says about the fox. It is {word} the house, not under it.', { word: 'on' })),
        step(r, t('Every word has to fit the picture. Here they all do.'), { solved: true }),
        step(ask(7, 'sentence', mine[0].id, mine.map((s) => s.id), { scenes: mine, shown: 'The owl is under the bus.' }), t('Your turn! Check every word with the picture.'), { task: true }),
      ];
    }
    case 8: {
      const r = ask(8, 'build', 'rainbow', [...'wnirbaoet'], { clue: 'Bands of color after a storm' });
      return [
        step(r, t('A long word is easier in parts. Say it slowly, and clap each part.')),
        step(r, t('The first part is {a}. You may know that word already.', { a: 'rain' }), { at: 4 }),
        step(r, t('Then comes {a}. Together they spell {word}.', { a: 'bow', word: 'rainbow' }), { solved: true }),
        step(ask(8, 'build', 'sunset', [...'tenussm'], { clue: 'When the sun goes down' }), t('Your turn! Spell {word}. It has two parts.', { word: 'sunset' }), { task: true }),
      ];
    }
    default: {
      const r = ask(9, 'parts', 'unhappy', ['happily', 'unhappy', 'happiness'], { clue: 'not happy' });
      return [
        step(r, t('Small parts at the start or the end of a word change what it means.')),
        step(r, t('{part} means “{meaning}”. So {word} means “{clue}”.', { part: 'un-', meaning: 'not', word: 'unhappy', clue: 'not happy' }), { solved: true }),
        step(ask(9, 'parts', 'careless', ['careless', 'careful', 'caring'], { clue: 'without care' }), t('{part} means “{meaning}”. So {word} means “{clue}”.', { part: '-less', meaning: 'without', word: 'careless', clue: 'without care' }), { solved: true }),
        step(ask(9, 'parts', 'reread', ['reader', 'misread', 'reread'], { clue: 'to read again' }), t('Your turn! {part} means “{meaning}”.', { part: 're-', meaning: 'again' }), { task: true }),
      ];
    }
  }
}

function mistake(round: LettersRound, tile: number, used: readonly number[]): Tip {
  const { mode, answer, shown = '' } = round;
  const chosen = round.tiles[tile];
  switch (mode) {
    case 'match':
      return tip(t('That is {b}. Look at the shape of {a} once more.', { a: answer, b: chosen }));
    case 'case':
      return tip(t('That is small {b}. Where is small {a}?', { a: shown, b: chosen.toUpperCase() }));
    case 'first':
      return tip(t('{word} does not start with {b}. Say it slowly, and listen to the start.', { word: answer, b: chosen }));
    case 'rhyme':
      return tip(t('{a} and {b}: their ends do not sound the same.', { a: shown, b: chosen }));
    case 'read':
      return tip(chosen[0] === answer[0] ? t('That is a picture of {b}. The start fits. Now look at the other letters.', { b: chosen }) : t('That is a picture of {b}. Look at the first letter of the word.', { b: chosen }));
    case 'sentence': {
      const is = round.scenes![tile];
      const want = round.scenes!.find((s) => s.id === answer)!;
      if (is.animal !== want.animal) return tip(t('That is another animal. Who is the sentence about?'));
      if (is.where !== want.where) return tip(t('The animal is right, but it is in the wrong place. Where should it be?'));
      if (is.count !== want.count) return tip(t('The animal is right. Now read how many things it has, and count them.'));
      return tip(t('The animal is right, but it has something else. Read the last word again.'));
    }
    case 'parts':
      return tip(t('{b} means something else. Look at how it starts and how it ends.', { b: chosen }));
    case 'build': {
      const later = answer.slice(used.length).includes(chosen);
      return tip(later ? t('{b} is in the word, but it comes later.', { b: chosen }) : t('{b} does not come next. Say the word slowly once more.', { b: chosen }));
    }
  }
}

function hint(round: LettersRound, step: number, used: readonly number[]): Tip {
  const { mode, answer, shown = '' } = round;
  const last = step >= LAST_HINT;
  switch (mode) {
    case 'match':
      if (step === 1) return tip(t('Does {a} have straight lines, or round ones?', { a: answer }));
      if (!last) return tip(t('Draw {a} in the air with your finger. Which one below goes the same way?', { a: answer }));
      return tip(t('This is {a}. Tap it!', { a: answer }));
    case 'case':
      if (step === 1) return tip(t('Small letters often keep a part of the big shape. What do you see in {a}?', { a: shown }));
      if (!last) return tip(t('Say each small letter out loud. Which one is called {a} too?', { a: shown }));
      return tip(t('This is small {a}. Tap it!', { a: shown }));
    case 'first':
      if (step === 1) return tip(t('Say {word} slowly. What do your lips and your tongue do first?', { word: answer }));
      if (!last) return tip(t('{word} starts like {other}. Which letter makes that sound?', { word: answer, other: STARTS_LIKE[answer[0]] }));
      return tip(t('{word} starts with {a}. Tap it!', { word: answer, a: answer[0] }));
    case 'rhyme':
      if (step === 1) return tip(t('Words rhyme when their ends sound the same. Say {word}, and listen to the end.', { word: shown }));
      if (!last) return tip(t('Say {word} before each picture: {list}. Which two sound alike?', { word: shown, list: round.tiles.join(', ') }));
      return tip(t('{a} and {b} rhyme. Tap it!', { a: shown, b: answer }));
    case 'read':
      if (step === 1) return tip(t('Put a finger under each letter, and say its sound.'));
      if (!last) return tip(t('The word starts like {other}. Which pictures start like that?', { other: STARTS_LIKE[answer[0]] }));
      return tip(t('The word is {word}. Tap the picture!', { word: answer }));
    case 'sentence':
      if (step === 1) return tip(t('Read one word at a time. Who is the sentence about?'));
      if (!last) return tip(round.key === 'has' ? t('Find the word for a number, and then count in the pictures.') : t('Find the word that says where: on, under, or next to.'));
      return tip(t('Every word fits this picture. Tap it!'));
    case 'parts': {
      const [part, meaning] = PARTS[answer];
      if (step === 1) return tip(t('The small parts at the start and the end change the meaning. What is different in each word?'));
      if (!last) return tip(t('{part} means “{meaning}”. Which word has that part?', { part, meaning }));
      return tip(t('{word} means “{clue}”. Tap it!', { word: answer, clue: round.clue! }));
    }
    case 'build': {
      const next = answer[used.length];
      if (last) return tip(t('The next letter is {a}. Tap it!', { a: next }));
      if (SILENT[answer] === used.length) return tip(t('The next letter is silent. You write it, but you do not say it.'));
      if (step === 1) {
        return tip(used.length === 0 ? t('Say the word slowly. What sound comes first?') : t('You have {done}. Say the word slowly. What comes after that?', { done: answer.slice(0, used.length) }));
      }
      return tip(VOWELS.includes(next) ? t('The next letter is a vowel. Your mouth is open when you say it.') : t('The next letter is not a vowel. Your lips, teeth, or tongue help to say it.'));
    }
  }
}

function reason(round: LettersRound): Tip {
  const { mode, answer, shown = '' } = round;
  switch (mode) {
    case 'match':
      return tip(t('Yes! Both are the letter {a}.', { a: answer }));
    case 'case':
      return tip(t('Yes! Big {a} and small {a} belong together.', { a: shown }));
    case 'first':
      return tip(t('Yes! {word} starts with {a}.', { word: answer, a: answer[0] }));
    case 'rhyme':
      return tip(t('Yes! {a}, {b}. They end with the same sound.', { a: shown, b: answer }));
    case 'read':
      return tip(t('Yes! The letters say {word}.', { word: answer }));
    case 'sentence':
      return tip(t('Yes! {sentence}', { sentence: shown }));
    case 'parts': {
      const [part, meaning] = PARTS[answer];
      return tip(t('Yes! {part} means “{meaning}”, so {word} means “{clue}”.', { part, meaning, word: answer, clue: round.clue! }));
    }
    case 'build':
      return tip(
        answer in SILENT
          ? t('Yes! {word}: {letters}. The {a} is silent: you see it, but you do not hear it.', { word: answer, letters: [...answer].join(' '), a: answer[SILENT[answer]] })
          : t('Yes! {word}: {letters}.', { word: answer, letters: [...answer].join(' ') }),
      );
  }
}

export const lettersTeacher: Teacher<LettersRound, number> = {
  lesson,
  needed: lettersNeeded,
  isRight: (round, tile, used) => !used.includes(tile) && isNextLetter(round, used.length, round.tiles[tile]),
  mistake,
  hint,
  reason,
};

/** For tests: every first letter a round can ask for needs a word to compare with. */
export const hasSoundExample = (word: string): boolean => word[0] in STARTS_LIKE && PICTURE_WORDS.every((w) => w.word !== STARTS_LIKE[word[0]]);
