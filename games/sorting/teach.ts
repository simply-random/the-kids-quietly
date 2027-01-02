import { joinList, t, tx, type TextKey } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { cardId, fitsClue, KINDS, type Card, type Option, type SortingRound } from './engine';

/** What the things in a group have in common. */
const SAME: Record<string, TextKey> = {
  animals: 'These are all animals.',
  sky: 'These are all up in the sky.',
  vehicles: 'You can ride in all of these.',
  plants: 'These all grow from the ground.',
  toys: 'You can play with all of these.',
};
const THREE: Record<string, TextKey> = {
  animals: 'Three of them are animals.',
  sky: 'Three of them are up in the sky.',
  vehicles: 'You can ride in three of them.',
  plants: 'Three of them are plants.',
  toys: 'You can play with three of them.',
};

const FILL: Record<Card['fill'], TextKey> = { solid: 'filled in', striped: 'striped', open: 'empty inside' };

const thing = (id: string): Option => Object.values(KINDS).flat().find((o) => o.id === id)!;
const card = (fill: Card['fill'], shape: Card['shape'], big = true): Card => ({ fill, shape, big });
const cards = (...all: Card[]): Option[] => all.map((c) => ({ id: cardId(c), card: c }));

/** The card that belongs in the gap, and whether another one matches its row and its column. */
const missing = (round: SortingRound): Card => round.choices.find((c) => c.id === round.answer)!.card!;
/** Cards that fit all the clues but the last. */
export const stillIn = (round: SortingRound, c: Card): boolean => round.clues!.slice(0, -1).every((clue) => fitsClue(c, clue));

function lesson(tier: number): LessonStep<SortingRound>[] {
  const yourTurn = (round: SortingRound, say: string): LessonStep<SortingRound> => ({ say, round, task: true });
  const make = (mode: SortingRound['mode'], key: string, choices: Option[], answer: string, more: Partial<SortingRound> = {}): SortingRound => ({ tier, mode, key, prompt: '', choices, answer, ...more });
  const things = (...ids: string[]) => ids.map(thing);
  switch (tier) {
    case 1: {
      const r = make('belong', 'animals', things('ball', 'cat', 'tree'), 'cat', { group: things('fox', 'bear') });
      return [
        { say: t('Look at these two. What is the same about them?'), round: r },
        { say: t('Both are animals. So we look for one more animal.'), round: r },
        { say: t('A cat is an animal too, so it goes with them.'), round: r, solved: true },
        yourTurn(make('belong', 'plants', things('flower', 'bus', 'owl'), 'flower', { group: things('tree', 'leaf') }), t('Your turn! A tree and a leaf. What is the same about them? Which one goes with them?')),
      ];
    }
    case 2: {
      const r = make('odd', 'animals', things('fox', 'drum', 'owl', 'bunny'), 'drum');
      return [
        { say: t('Three of these go together, and one does not.'), round: r },
        { say: t('A fox, an owl, and a bunny are animals. A drum is not.'), round: r, solved: true },
        yourTurn(make('odd', 'sky', things('moon', 'star', 'cloud', 'fox'), 'fox'), t('Your turn! Say what three of them have in common. Which one does not belong?')),
      ];
    }
    case 3:
    case 4: {
      const r = make('grid', 'grid', cards(card('solid', 'circle'), card('striped', 'square'), card('solid', 'square')), cardId(card('striped', 'square')), {
        grid: [card('solid', 'circle'), card('striped', 'circle'), card('solid', 'square'), null],
        columns: 2,
      });
      const mine = make('grid', 'grid', cards(card('open', 'triangle'), card('striped', 'triangle'), card('open', 'circle')), cardId(card('open', 'triangle')), {
        grid: [null, card('striped', 'triangle'), card('open', 'circle'), card('striped', 'circle')],
        columns: 2,
      });
      return [
        { say: t('Look along each row. The shape stays the same: circles on top, and squares below.'), round: r },
        { say: t('Now look down each column. Here they are filled in, and there they have stripes.'), round: r },
        { say: t('So the gap needs a square, and it needs stripes.'), round: r, solved: true },
        yourTurn(mine, t('Your turn! Which shape does the row need? And what does the column need?')),
      ];
    }
    case 5: {
      const r = make('clues', 'not', cards(card('solid', 'circle'), card('striped', 'square'), card('solid', 'square'), card('open', 'circle')), cardId(card('solid', 'square')), {
        clues: [t('It is not a circle.'), t('It is filled in.')],
      });
      const mine = make('clues', 'not', cards(card('open', 'triangle'), card('striped', 'circle'), card('striped', 'triangle'), card('open', 'square')), cardId(card('striped', 'triangle')), {
        clues: [t('It is a triangle.'), t('It is not empty inside.')],
      });
      return [
        { say: t('Use one clue at a time. “It is not a circle”: now no circle can be right.'), round: r, show: true },
        { say: t('Look only at what is left. “It is filled in”: that leaves one.'), round: r, solved: true },
        yourTurn(mine, t('Your turn! Which ones does the first clue leave? Then use the second.')),
      ];
    }
    default: {
      const order = (line: string[], clues: [string, string][], key: string, answer: string) =>
        make('order', key, things(...[...line].sort()), answer, { line, clues: clues.map(([a, b]) => t('The {a} is older than the {b}.', { a: tx(a), b: tx(b) })) });
      const r = order(['owl', 'fox', 'bear'], [['fox', 'bear'], ['owl', 'fox']], 'oldest', 'owl');
      return [
        { say: t('Make a line in your head, with the oldest first. The fox comes before the bear.'), round: r },
        { say: t('The owl is older than the fox, so the owl goes in front: owl, fox, bear.'), round: r },
        { say: t('Now the line tells you everything. The oldest is the owl.'), round: r, solved: true },
        yourTurn(order(['turtle', 'cat', 'bunny'], [['turtle', 'cat'], ['cat', 'bunny']], 'youngest', 'bunny'), t('Your turn! Who is the youngest? That one is at the end of the line.')),
      ];
    }
  }
}

function mistake(round: SortingRound, id: string): Tip {
  switch (round.mode) {
    case 'belong':
      return { say: t('What is the same about the two at the top? The {b} is not like that.', { b: tx(id) }) };
    case 'odd':
      return { say: t('The {b} goes with two others. Which one is different from them?', { b: tx(id) }) };
    case 'grid': {
      const chosen = round.choices.find((c) => c.id === id)!.card!;
      return chosen.shape !== missing(round).shape
        ? { say: t('Look along the row of the gap. Which shape is there?') }
        : { say: t('The shape is right. Now look down the column: how are those filled?') };
    }
    case 'clues': {
      const chosen = round.choices.find((c) => c.id === id)!.card!;
      return { say: t('Check this clue: “{clue}” Is that true of the one you picked?', { clue: round.clues!.find((c) => !fitsClue(chosen, c))! }) };
    }
    case 'order':
      if (round.key === 'oldest') return { say: t('A clue says that someone is older than the {b}. Who is the oldest?', { b: tx(id) }) };
      if (round.key === 'youngest') return { say: t('A clue says that someone is younger than the {b}. Who is the youngest?', { b: tx(id) }) };
      return { say: t('The second oldest has just one animal in front. Is that so for the {b}?', { b: tx(id) }) };
  }
}

function hint(round: SortingRound, step: number): Tip {
  const last = step >= LAST_HINT;
  const name = tx(round.answer);
  switch (round.mode) {
    case 'belong':
      if (step === 1) return { say: t('Say what the two at the top are. What can they both do, or where are they both?') };
      if (!last) return { say: `${t(SAME[round.key])} ${t('Which one goes with them?')}` };
      return { say: t('The {a} goes with them. Tap it!', { a: name }) };
    case 'odd':
      if (step === 1) return { say: t('Say what each one is. What do three of them have in common?') };
      if (!last) return { say: `${t(THREE[round.key])} ${t('Which one is not like that?')}` };
      return { say: t('The {a} does not belong. Tap it!', { a: name }) };
    case 'grid': {
      const { shape, fill } = missing(round);
      if (step === 1) return { say: t('Look along the row of the gap, and then down its column. What stays the same?') };
      if (!last) return { say: t('The row needs a {shape}. Now look down the column: how are those filled?', { shape: tx(shape) }) };
      return { say: t('It is a {shape}: {fill}. Tap it!', { shape: tx(shape), fill: t(FILL[fill]) }) };
    }
    case 'clues': {
      const { clues } = round;
      if (step === 1) return { say: t('Start with one clue: “{clue}” Which ones does it leave?', { clue: clues![0] }) };
      if (!last) return { say: t('The pale ones are out. Now the last clue: “{clue}”', { clue: clues![clues!.length - 1] }) };
      return { say: t('This one fits every clue. Tap it!') };
    }
    case 'order':
      if (step === 1) return { say: t('Write down or think of a line, with the oldest first. Put in two animals from one clue.') };
      if (!last) {
        if (round.key === 'oldest') return { say: t('Nobody is older than the oldest. Look for the animal that no clue puts behind another.') };
        if (round.key === 'youngest') return { say: t('Nobody is younger than the youngest. Look for the animal that no clue puts in front of another.') };
        return { say: t('First find the oldest: nobody is older. Who comes right after that one?') };
      }
      return { say: t('Oldest first: {list}. So it is the {a}. Tap it!', { list: joinList(round.line!.map(tx)), a: name }) };
  }
}

function reason(round: SortingRound): Tip {
  const name = tx(round.answer);
  switch (round.mode) {
    case 'belong':
      return { say: `${t('Yes!')} ${t(SAME[round.key])}` };
    case 'odd':
      return { say: t('Yes! {three} The {a} is different.', { three: t(THREE[round.key]), a: name }) };
    case 'grid': {
      const { shape, fill } = missing(round);
      return { say: t('Yes! The row needs a {shape}, and everything in the column is {fill}.', { shape: tx(shape), fill: t(FILL[fill]) }) };
    }
    case 'clues':
      return { say: t('Yes! It is the only one that fits every clue.') };
    case 'order':
      return { say: t('Yes! Oldest first: {list}.', { list: joinList(round.line!.map(tx)) }) };
  }
}

export const sortingTeacher: Teacher<SortingRound> = {
  lesson,
  lessonFor: (tier) => (tier === 4 ? 3 : tier),
  isRight: (round, id) => id === round.answer,
  mistake,
  hint,
  reason,
};
