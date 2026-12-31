import type { WordPicture } from '../../shared/WordPictures';

/**
 * Words that rhyme with a pictured word. The first list is read out and shown;
 * `pictures` are the ones that can be the answer. Pictures in one group all rhyme with each other.
 */
export const RHYMES: readonly { pictures: readonly string[]; words: readonly string[] }[] = [
  { pictures: ['sun'], words: ['run', 'fun'] },
  { pictures: ['star'], words: ['car', 'far'] },
  { pictures: ['moon'], words: ['spoon', 'soon'] },
  { pictures: ['fish'], words: ['dish', 'wish'] },
  { pictures: ['tree', 'key'], words: ['bee', 'three'] },
  { pictures: ['fox'], words: ['box', 'rocks'] },
  { pictures: ['bear'], words: ['chair', 'pear'] },
  { pictures: ['whale'], words: ['tail', 'snail'] },
  { pictures: ['cat', 'hat'], words: ['mat', 'bat'] },
  { pictures: ['cup'], words: ['up', 'pup'] },
  { pictures: ['egg'], words: ['leg', 'beg'] },
  { pictures: ['ball'], words: ['wall', 'tall'] },
  { pictures: ['book'], words: ['look', 'cook'] },
  { pictures: ['kite'], words: ['light', 'night'] },
  { pictures: ['bell'], words: ['shell', 'well'] },
  { pictures: ['cake'], words: ['snake', 'lake'] },
  { pictures: ['boat'], words: ['goat', 'coat'] },
  { pictures: ['door'], words: ['four', 'floor'] },
  { pictures: ['lamp'], words: ['camp', 'stamp'] },
  { pictures: ['house'], words: ['mouse'] },
  { pictures: ['rain'], words: ['train', 'plane'] },
  { pictures: ['crown'], words: ['town', 'brown'] },
];

/** Words that can be sounded out letter by letter (or with one common pair, like "sh"). */
export const SOUND_OUT_WORDS: readonly string[] = [
  'sun', 'hat', 'cup', 'bus', 'egg', 'fox', 'cat', 'fish', 'drum', 'lamp', 'bell',
];

/** Longer words made from a smaller word and a beginning or ending. */
export const WORD_PARTS: readonly { clue: string; answer: string; wrong: readonly string[] }[] = [
  { clue: 'not happy', answer: 'unhappy', wrong: ['happily', 'happiness'] },
  { clue: 'not kind', answer: 'unkind', wrong: ['kindly', 'kindness'] },
  { clue: 'being kind', answer: 'kindness', wrong: ['unkind', 'kindly'] },
  { clue: 'to read again', answer: 'reread', wrong: ['misread', 'reader'] },
  { clue: 'to build again', answer: 'rebuild', wrong: ['builder', 'building'] },
  { clue: 'full of care', answer: 'careful', wrong: ['careless', 'caring'] },
  { clue: 'without fear', answer: 'fearless', wrong: ['fearful', 'feared'] },
  { clue: 'without hope', answer: 'hopeless', wrong: ['hopeful', 'hoping'] },
  { clue: 'full of color', answer: 'colorful', wrong: ['colorless', 'coloring'] },
  { clue: 'a person who teaches', answer: 'teacher', wrong: ['teaching', 'teachable'] },
  { clue: 'to spell wrongly', answer: 'misspell', wrong: ['speller', 'spelling'] },
  { clue: 'to heat before', answer: 'preheat', wrong: ['reheat', 'heater'] },
  { clue: 'to pay before', answer: 'prepay', wrong: ['repay', 'payment'] },
  { clue: 'able to be washed', answer: 'washable', wrong: ['washer', 'washing'] },
  { clue: 'in a quiet way', answer: 'quietly', wrong: ['quieter', 'quietest'] },
  { clue: 'tall, more than all the others', answer: 'tallest', wrong: ['taller', 'tallness'] },
  { clue: 'more brave', answer: 'braver', wrong: ['bravest', 'bravely'] },
  { clue: 'not possible', answer: 'impossible', wrong: ['possibly', 'possibility'] },
  { clue: 'not able to be seen', answer: 'invisible', wrong: ['visible', 'visibly'] },
  { clue: 'to not agree', answer: 'disagree', wrong: ['agreement', 'agreeing'] },
  { clue: 'to cook too long', answer: 'overcook', wrong: ['undercook', 'cooker'] },
  { clue: 'a bike with three wheels', answer: 'tricycle', wrong: ['bicycle', 'unicycle'] },
  { clue: 'half of a circle', answer: 'semicircle', wrong: ['circular', 'encircle'] },
];

const ANIMALS: readonly { word: string; picture: WordPicture }[] = [
  { word: 'fox', picture: { set: 'animal', id: 'fox' } },
  { word: 'bear', picture: { set: 'animal', id: 'bear' } },
  { word: 'owl', picture: { set: 'animal', id: 'owl' } },
  { word: 'turtle', picture: { set: 'animal', id: 'turtle' } },
  { word: 'bunny', picture: { set: 'animal', id: 'bunny' } },
  { word: 'cat', picture: { set: 'item', id: 'cat' } },
];
const PLACES: readonly { word: string; picture: WordPicture }[] = [
  { word: 'house', picture: { set: 'item', id: 'house' } },
  { word: 'bus', picture: { set: 'item', id: 'bus' } },
  { word: 'drum', picture: { set: 'item', id: 'drum' } },
  { word: 'cloud', picture: { set: 'item', id: 'cloud' } },
];
const THINGS: readonly { word: string; picture: WordPicture }[] = [
  { word: 'ball', picture: { set: 'item', id: 'ball' } },
  { word: 'hat', picture: { set: 'item', id: 'hat' } },
  { word: 'cup', picture: { set: 'item', id: 'cup' } },
  { word: 'egg', picture: { set: 'item', id: 'egg' } },
  { word: 'book', picture: { set: 'item', id: 'book' } },
  { word: 'key', picture: { set: 'item', id: 'key' } },
];
const WHERE = ['on', 'under', 'next to'] as const;
const COUNTS = ['one', 'two', 'three', 'four'] as const;

/** A little picture put together to match, or not match, a sentence. */
export interface Scene {
  id: string;
  animal: WordPicture;
  thing: WordPicture;
  /** Where the animal is; without it, the animal has `count` things beside it. */
  where?: (typeof WHERE)[number];
  count: number;
}

const other = <T>(all: readonly T[], not: T, rng: () => number): T => {
  const rest = all.filter((x) => x !== not);
  return rest[Math.floor(rng() * rest.length)];
};
const any = <T>(all: readonly T[], rng: () => number): T => all[Math.floor(rng() * all.length)];

/** A sentence with the scene it describes first, then two that differ from it by one thing each. */
export function makeSentence(rng: () => number): { sentence: string; key: string; scenes: Scene[] } {
  const animal = any(ANIMALS, rng);
  const otherAnimal = other(ANIMALS, animal, rng);
  if (rng() < 0.6) {
    const place = any(PLACES, rng);
    const where = any(WHERE, rng);
    const scene = (a: typeof animal, w: typeof where): Scene => ({
      id: `${a.word}-${w}-${place.word}`,
      animal: a.picture,
      thing: place.picture,
      where: w,
      count: 1,
    });
    return {
      sentence: `The ${animal.word} is ${where} the ${place.word}.`,
      key: where.replace(' ', '-'),
      scenes: [scene(animal, where), scene(animal, other(WHERE, where, rng)), scene(otherAnimal, where)],
    };
  }
  const thing = any(THINGS, rng);
  const count = 2 + Math.floor(rng() * 3);
  const scene = (t: typeof thing, n: number): Scene => ({
    id: `${animal.word}-has-${n}-${t.word}`,
    animal: animal.picture,
    thing: t.picture,
    count: n,
  });
  return {
    sentence: `The ${animal.word} has ${COUNTS[count - 1]} ${thing.word}s.`,
    key: 'has',
    scenes: [scene(thing, count), scene(thing, other([2, 3, 4], count, rng)), scene(other(THINGS, thing, rng), count)],
  };
}
