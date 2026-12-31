import type { ItemId, WordPicture } from '../../shared/WordPictures';
import type { StickerId } from '../../shared/Icons';
import type { AvatarId } from '../../shared/profiles';
import { t } from '../../shared/i18n';
import { makeSentence, RHYMES, SOUND_OUT_WORDS, WORD_PARTS, type Scene } from './reading';

export interface LettersRound {
  tier: number;
  /**
   * match: same letter · case: small letter for a capital · first: first letter of a pictured word ·
   * rhyme: picture that rhymes · read: picture for a written word · build: spell the word ·
   * sentence: scene for a sentence · parts: word with the right beginning or ending
   */
  mode: 'match' | 'case' | 'first' | 'rhyme' | 'read' | 'build' | 'sentence' | 'parts';
  /** The word, letter or scene that finishes the round. */
  answer: string;
  /** What this round teaches, for bringing it back later: the letter or the word. */
  key: string;
  picture?: WordPicture;
  clue?: string;
  /** Written large on the card: a letter, a word or a sentence. */
  shown?: string;
  /** Letters, words or scenes to pick from. */
  tiles: string[];
  /** Sentence rounds: the scene behind each tile. */
  scenes?: Scene[];
  /** Read out once solved. */
  spokenAnswer?: string;
  spokenPrompt: string;
  textPrompt: string;
}

const sticker = (id: StickerId): WordPicture => ({ set: 'sticker', id });
const animal = (id: AvatarId): WordPicture => ({ set: 'animal', id });

const item = (id: ItemId, first = true) => ({ word: id, picture: { set: 'item', id } as WordPicture, first, build: true });

/** Short words with a picture. `first` marks words whose first letter makes its usual sound. */
export const PICTURE_WORDS: readonly { word: string; picture: WordPicture; first: boolean; build: boolean }[] = [
  { word: 'sun', picture: sticker('sun'), first: true, build: true },
  { word: 'star', picture: sticker('star'), first: true, build: true },
  { word: 'moon', picture: sticker('moon'), first: true, build: true },
  { word: 'fish', picture: sticker('fish'), first: true, build: true },
  { word: 'tree', picture: sticker('tree'), first: true, build: true },
  { word: 'leaf', picture: sticker('leaf'), first: true, build: true },
  { word: 'heart', picture: sticker('heart'), first: true, build: false },
  { word: 'rocket', picture: sticker('rocket'), first: true, build: false },
  { word: 'flower', picture: sticker('flower'), first: true, build: false },
  { word: 'crown', picture: sticker('crown'), first: true, build: true },
  { word: 'fox', picture: animal('fox'), first: true, build: true },
  { word: 'bear', picture: animal('bear'), first: true, build: true },
  { word: 'owl', picture: animal('owl'), first: false, build: true },
  { word: 'turtle', picture: animal('turtle'), first: true, build: false },
  { word: 'bunny', picture: animal('bunny'), first: true, build: false },
  { word: 'whale', picture: animal('whale'), first: true, build: false },
  item('cup'),
  item('hat'),
  item('key'),
  item('egg'),
  item('bus'),
  item('ball'),
  item('book'),
  item('kite'),
  item('bell'),
  item('cake'),
  item('boat'),
  item('door'),
  item('lamp'),
  item('drum', false),
  item('house'),
  item('cat'),
  item('rain'),
  item('cloud'),
  item('fire'),
];

export const pictureOf = (word: string): WordPicture | undefined =>
  PICTURE_WORDS.find((w) => w.word === word)?.picture;

/** Words worth learning to spell, each with a clue that never contains the word. */
export const CLUE_WORDS: readonly { word: string; clue: string }[] = [
  { word: 'island', clue: 'Land with water all around it' },
  { word: 'knight', clue: 'A rider in armor from long ago' },
  { word: 'castle', clue: 'A stone home for a king or queen' },
  { word: 'bridge', clue: 'It lets you cross over a river' },
  { word: 'planet', clue: 'Earth is one, and so is Mars' },
  { word: 'winter', clue: 'The coldest season' },
  { word: 'autumn', clue: 'The season when leaves fall' },
  { word: 'garden', clue: 'A place to grow flowers and vegetables' },
  { word: 'thunder', clue: 'The loud rumble after lightning' },
  { word: 'whisper', clue: 'To speak very softly' },
  { word: 'feather', clue: 'A bird has many of these' },
  { word: 'library', clue: 'A quiet place to borrow books' },
  { word: 'journey', clue: 'A long trip' },
  { word: 'breakfast', clue: 'The first meal of the day' },
  { word: 'compass', clue: 'Its needle points north' },
  { word: 'rainbow', clue: 'Bands of color after a storm' },
  { word: 'mountain', clue: 'Much taller than a hill' },
  { word: 'dolphin', clue: 'A clever sea animal that leaps and clicks' },
  { word: 'blanket', clue: 'It keeps you warm in bed' },
  { word: 'honest', clue: 'Someone who tells the truth' },
  { word: 'scissors', clue: 'You cut paper with these' },
  { word: 'kitchen', clue: 'The room where food is cooked' },
];

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');

/** Capitals that are easy to mix up are never offered together to the youngest. */
const LOOKALIKES = ['BDPR', 'CGOQ', 'EF', 'MNW', 'UVY', 'ILTJ', 'KX', 'SZ', 'AVH'];
/** The same for small letters. */
const SMALL_LOOKALIKES = ['bdpqg', 'nmhru', 'ijltf', 'vwyu', 'ceoa', 'kx', 'sz', 'aqgd'];
/** First letters that can make the same sound are never offered together. */
const SOUNDALIKES = ['ckqs', 'sz', 'gj', 'fv', 'wh'];

export function areConfusable(a: string, b: string, groups: 'look' | 'small' | 'sound'): boolean {
  const all = { look: LOOKALIKES, small: SMALL_LOOKALIKES, sound: SOUNDALIKES }[groups];
  return all.some((g) => g.includes(a) && g.includes(b));
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function extraLetters(word: string, count: number, rng: () => number): string[] {
  return shuffle(ALPHABET.filter((l) => !word.includes(l)), rng).slice(0, count);
}

/**
 * Tier 1 (Early 3-5): find the matching capital letter
 * Tier 2: find the small letter for a capital
 * Tier 3 (Emerging 5-7): first letter of a pictured word
 * Tier 4: find the picture that rhymes
 * Tier 5: sound out a written word and find its picture
 * Tier 6: build a short pictured word
 * Tier 7 (Independent 7-9): read a sentence and find its scene
 * Tier 8 (Sharp 9+): spell a longer word from a clue
 * Tier 9: choose the word with the right beginning or ending
 *
 * `avoid` is the previous answer, so the same word never comes up twice in a row.
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateLettersRound(
  tier: number,
  avoid?: string,
  rng: () => number = Math.random,
  want?: string,
): LettersRound {
  /** Narrows to the wanted entries, unless there are none. */
  const wanted = <T,>(all: readonly T[], matches: (entry: T) => boolean): readonly T[] => {
    const found = want ? all.filter(matches) : [];
    return found.length > 0 ? found : all;
  };

  const clamped = Math.max(1, Math.min(9, tier));

  if (clamped === 1) {
    const capitals = ALPHABET.map((l) => l.toUpperCase());
    const answer = pick(wanted(capitals.filter((l) => l !== avoid), (l) => l === want), rng);
    const others = shuffle(
      capitals.filter((l) => l !== answer && !areConfusable(l, answer, 'look')),
      rng,
    ).slice(0, 2);
    return {
      tier: 1,
      mode: 'match',
      answer,
      shown: answer,
      key: answer,
      tiles: shuffle([answer, ...others], rng),
      spokenPrompt: `Find the letter ${answer}!`,
      textPrompt: t('Find the same letter'),
    };
  }

  if (clamped === 2) {
    const answer = pick(wanted(ALPHABET.filter((l) => l !== avoid), (l) => l === want), rng);
    const others = shuffle(
      ALPHABET.filter((l) => l !== answer && !areConfusable(l, answer, 'small')),
      rng,
    ).slice(0, 2);
    const capital = answer.toUpperCase();
    return {
      tier: 2,
      mode: 'case',
      answer,
      key: answer,
      shown: capital,
      tiles: shuffle([answer, ...others], rng),
      spokenPrompt: `This is big ${capital}. Find the small ${capital}!`,
      textPrompt: t('Find the small letter'),
    };
  }

  if (clamped === 4) {
    const all = RHYMES.flatMap((group) => group.pictures.map((answer) => ({ answer, group })));
    const { answer, group } = pick(
      wanted(all.filter((r) => r.answer !== avoid), (r) => r.answer === want),
      rng,
    );
    const word = pick(group.words, rng);
    const others = shuffle(RHYMES.filter((g) => g !== group), rng).slice(0, 2).map((g) => pick(g.pictures, rng));
    return {
      tier: 4,
      mode: 'rhyme',
      answer,
      key: answer,
      shown: word,
      tiles: shuffle([answer, ...others], rng),
      spokenPrompt: `Which picture rhymes with ${word}?`,
      spokenAnswer: `${word}, ${answer}`,
      textPrompt: t('Which one rhymes?'),
    };
  }

  if (clamped === 5) {
    const answer = pick(wanted(SOUND_OUT_WORDS.filter((w) => w !== avoid), (w) => w === want), rng);
    return {
      tier: 5,
      mode: 'read',
      answer,
      key: answer,
      shown: answer,
      tiles: shuffle([answer, ...shuffle(SOUND_OUT_WORDS.filter((w) => w !== answer), rng).slice(0, 2)], rng),
      // Never says the word: reading it is the point.
      spokenPrompt: 'Sound out the word. Which picture is it?',
      spokenAnswer: answer,
      textPrompt: t('Read the word'),
    };
  }

  if (clamped === 7) {
    let made = makeSentence(rng);
    for (let i = 0; i < 400 && ((want && made.key !== want) || made.scenes[0].id === avoid); i++) made = makeSentence(rng);
    const scenes = shuffle(made.scenes, rng);
    return {
      tier: 7,
      mode: 'sentence',
      answer: made.scenes[0].id,
      key: made.key,
      shown: made.sentence,
      tiles: scenes.map((s) => s.id),
      scenes,
      spokenPrompt: 'Read the sentence. Which picture matches?',
      spokenAnswer: made.sentence,
      textPrompt: t('Read, then find the picture'),
    };
  }

  if (clamped === 9) {
    const entry = pick(wanted(WORD_PARTS.filter((w) => w.answer !== avoid), (w) => w.answer === want), rng);
    return {
      tier: 9,
      mode: 'parts',
      answer: entry.answer,
      key: entry.answer,
      clue: entry.clue,
      tiles: shuffle([entry.answer, ...entry.wrong], rng),
      spokenPrompt: `Which word means: ${entry.clue}?`,
      spokenAnswer: entry.answer,
      textPrompt: t('Which word means this?'),
    };
  }

  if (clamped === 3) {
    const entry = pick(
      wanted(PICTURE_WORDS.filter((w) => w.first && w.word !== avoid), (w) => w.word[0] === want),
      rng,
    );
    const first = entry.word[0];
    const others = shuffle(
      ALPHABET.filter((l) => l !== first && !areConfusable(l, first, 'sound')),
      rng,
    ).slice(0, 2);
    return {
      tier: 3,
      mode: 'first',
      answer: entry.word,
      key: first,
      picture: entry.picture,
      tiles: shuffle([first, ...others], rng),
      spokenPrompt: `What letter does ${entry.word} start with?`,
      textPrompt: t('Which letter comes first?'),
    };
  }

  if (clamped === 6) {
    const entry = pick(
      wanted(PICTURE_WORDS.filter((w) => w.build && w.word !== avoid), (w) => w.word === want),
      rng,
    );
    return {
      tier: 6,
      mode: 'build',
      answer: entry.word,
      key: entry.word,
      picture: entry.picture,
      tiles: shuffle([...entry.word, ...extraLetters(entry.word, 2, rng)], rng),
      spokenPrompt: `Build the word ${entry.word}!`,
      textPrompt: t('Build the word'),
    };
  }

  const entry = pick(wanted(CLUE_WORDS.filter((w) => w.word !== avoid), (w) => w.word === want), rng);
  return {
    tier: 8,
    mode: 'build',
    answer: entry.word,
    key: entry.word,
    clue: entry.clue,
    tiles: shuffle([...entry.word, ...extraLetters(entry.word, 3, rng)], rng),
    spokenPrompt: `Spell ${entry.word}. ${entry.clue}.`,
    textPrompt: t('Spell the word'),
  };
}

/** How many tiles the child has to pick to finish the round. */
export function lettersNeeded(round: LettersRound): number {
  return round.mode === 'build' ? round.answer.length : 1;
}

export function isNextLetter(round: LettersRound, placed: number, letter: string): boolean {
  if (placed >= lettersNeeded(round)) return false;
  // Words are spelled, or started, one letter at a time; everything else is one whole choice.
  return round.mode === 'build' || round.mode === 'first' ? round.answer[placed] === letter : round.answer === letter;
}
