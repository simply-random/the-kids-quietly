import type { StickerId } from '../../shared/Icons';
import type { AvatarId } from '../../shared/profiles';

/** Everyday things drawn in pictures.tsx; each id is also the word. */
export type ItemId =
  | 'cup'
  | 'hat'
  | 'key'
  | 'egg'
  | 'bus'
  | 'ball'
  | 'book'
  | 'kite'
  | 'bell'
  | 'cake'
  | 'boat'
  | 'door'
  | 'lamp'
  | 'drum'
  | 'house';

export type WordPicture =
  | { set: 'sticker'; id: StickerId }
  | { set: 'animal'; id: AvatarId }
  | { set: 'item'; id: ItemId };

export interface LettersRound {
  tier: number;
  /** match: same letter · first: first letter of a pictured word · build: spell the word */
  mode: 'match' | 'first' | 'build';
  /** Lowercase word, or the single uppercase letter to match. */
  answer: string;
  /** What this round teaches, for bringing it back later: the letter or the word. */
  key: string;
  picture?: WordPicture;
  clue?: string;
  /** Letters to pick from. */
  tiles: string[];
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
];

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
/** First letters that can make the same sound are never offered together. */
const SOUNDALIKES = ['ckqs', 'sz', 'gj', 'fv', 'wh'];

export function areConfusable(a: string, b: string, groups: 'look' | 'sound'): boolean {
  return (groups === 'look' ? LOOKALIKES : SOUNDALIKES).some((g) => g.includes(a) && g.includes(b));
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
 * Tier 2 (Emerging 5-7): first letter of a pictured word
 * Tier 3 (Independent 7-9): build a short pictured word
 * Tier 4 (Sharp 9+): spell a longer word from a clue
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

  const clamped = Math.max(1, Math.min(4, tier));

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
      key: answer,
      tiles: shuffle([answer, ...others], rng),
      spokenPrompt: `Find the letter ${answer}!`,
      textPrompt: 'Find the same letter',
    };
  }

  if (clamped === 2) {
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
      tier: 2,
      mode: 'first',
      answer: entry.word,
      key: first,
      picture: entry.picture,
      tiles: shuffle([first, ...others], rng),
      spokenPrompt: `What letter does ${entry.word} start with?`,
      textPrompt: 'Which letter comes first?',
    };
  }

  if (clamped === 3) {
    const entry = pick(
      wanted(PICTURE_WORDS.filter((w) => w.build && w.word !== avoid), (w) => w.word === want),
      rng,
    );
    return {
      tier: 3,
      mode: 'build',
      answer: entry.word,
      key: entry.word,
      picture: entry.picture,
      tiles: shuffle([...entry.word, ...extraLetters(entry.word, 2, rng)], rng),
      spokenPrompt: `Build the word ${entry.word}!`,
      textPrompt: 'Build the word',
    };
  }

  const entry = pick(wanted(CLUE_WORDS.filter((w) => w.word !== avoid), (w) => w.word === want), rng);
  return {
    tier: 4,
    mode: 'build',
    answer: entry.word,
    key: entry.word,
    clue: entry.clue,
    tiles: shuffle([...entry.word, ...extraLetters(entry.word, 3, rng)], rng),
    spokenPrompt: `Spell ${entry.word}. ${entry.clue}.`,
    textPrompt: 'Spell the word',
  };
}

/** How many letters the child has to place to finish the round. */
export function lettersNeeded(round: LettersRound): number {
  return round.mode === 'build' ? round.answer.length : 1;
}

export function isNextLetter(round: LettersRound, placed: number, letter: string): boolean {
  return placed < lettersNeeded(round) && round.answer[placed] === letter;
}
