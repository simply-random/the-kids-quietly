import type { StageId } from './stages';

/** Things to try away from the screen, shown when a session ends. */
export const OFF_SCREEN_IDEAS: Record<StageId, readonly string[]> = {
  early: [
    'Count the stairs together.',
    'Find three round things.',
    'Sort the socks into pairs.',
    'Hop like a bunny, then stretch like a cat.',
    'Tell someone about your favorite animal.',
    'Draw a big sun with your finger on the table.',
  ],
  emerging: [
    'Find five things that start with the same letter.',
    'Think of three words that rhyme with cat.',
    'Help set the table and count the spoons.',
    'Draw a map of your room.',
    'Ask someone to read you a story.',
    'Build the tallest tower you can.',
  ],
  independent: [
    'Read a page of a book to someone.',
    'Look at a clock and work out how long until dinner.',
    'Write a short note and hide it for someone to find.',
    'Help measure something in the kitchen.',
    'Make up a pattern with coins or buttons.',
    'Go outside and find four different leaves.',
  ],
  sharp: [
    'Teach someone something you learned today.',
    'Halve or double a recipe with a grown-up.',
    'Write three clues for a treasure hunt.',
    'Read a chapter of a book.',
    'Learn one new word and use it at dinner.',
    'Plan a perfect Saturday, hour by hour.',
  ],
};

export function pickIdea(stage: StageId, rng: () => number = Math.random): string {
  const ideas = OFF_SCREEN_IDEAS[stage];
  return ideas[Math.floor(rng() * ideas.length)];
}
