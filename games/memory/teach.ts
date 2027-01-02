import { t, tx } from '../../shared/i18n';
import { LAST_HINT, type Teacher, type Tip } from '../../shared/teaching';
import type { MemoryCard, MemoryDeck } from './engine';

export const nameOf = (card: MemoryCard): string => tx(card.label);
const card = (pairId: MemoryCard['pairId'], label: string, side: 'a' | 'b'): MemoryCard => ({ uid: `${pairId}-${side}`, pairId, label, matched: false });

/** The lesson's four cards, and which of them lie open at each step. */
const LESSON: MemoryDeck = { tier: 1, cols: 2, cards: [card('star', 'Star', 'a'), card('moon', 'Moon', 'a'), card('moon', 'Moon', 'b'), card('star', 'Star', 'b')] };
export const LESSON_OPEN: readonly (readonly string[])[] = [[], ['star-a'], ['star-a', 'moon-a'], ['moon-b']];
const MATE = 'moon-a';

/** Where to look for the card that is wanted. `open` is the card already turned over, if there is one. */
export function memoryHint(deck: MemoryDeck, step: number, target: MemoryCard, open?: MemoryCard): Tip {
  const row = Math.floor(deck.cards.indexOf(target) / deck.cols) + 1;
  if (step === 1) return { say: open ? t('Where did you see the other one? Think of the cards you have turned over: {a}.', { a: nameOf(open) }) : t('Turn over a card. Say out loud what it is and where it is.') };
  if (step < LAST_HINT) return { say: open ? t('The other one is in row {n}, counted from the top.', { n: row }) : t('Try a card in row {n}, counted from the top.', { n: row }) };
  return { say: open ? t('Here is the other one. Tap it!') : t('Start with this card. Tap it!') };
}

export const forgotten = (card: MemoryCard): Tip => ({ say: t('You have seen the other one before: {a}. Where was it?', { a: nameOf(card) }) });
export const noPair = (a: MemoryCard, b: MemoryCard): Tip => ({ say: t('Not a pair: {a}, {b}. Now you know where they are.', { a: nameOf(a), b: nameOf(b) }) });

/** In the lesson, a choice is the card that goes with the open one. The game itself is played in App.tsx. */
export const memoryTeacher: Teacher<MemoryDeck> = {
  lesson: () => [
    { say: t('Every picture is here twice. The cards lie face down.'), round: LESSON, at: 0 },
    { say: t('Turn one over. Say what it is and where it is: a star, in the top left.'), round: LESSON, at: 1 },
    { say: t('A moon. Not a pair, but now you know where the moon is: in the top right.'), round: LESSON, at: 2 },
    { say: t('They turn back. Now here is another moon! Your turn: where was the first one?'), round: LESSON, at: 3, task: true },
  ],
  lessonFor: () => 1,
  isRight: (_, uid) => uid === MATE,
  mistake: () => ({ say: t('Not there. You saw the first moon at the top. On which side?') }),
  hint: (deck, step) => memoryHint(deck, step, deck.cards[1], deck.cards[2]),
  reason: (deck) => ({ say: deck === LESSON ? t('A pair! Saying where a card is helps you find it again.') : t('You found every pair! Saying where a card is helps you find it again.') }),
};
