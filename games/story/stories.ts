import type { TextKey } from '../../shared/i18n';
import type { TalkWordId } from '../../shared/TalkPictures';

export type StoryId =
  | 'teddy' | 'swing' | 'tower' | 'knee' | 'rain' | 'birthday' | 'storm' | 'picnic' | 'ball' | 'puppy' | 'thirsty' | 'shoes';

/** One picture of one story, counted from 0. */
export type PageRef = readonly [story: StoryId, page: number];

interface Moment {
  /** The page it is asked on, counted from 0. */
  page: number;
  who: 'Mia' | 'Leo';
  answer: TalkWordId;
  /** Others that would also fit here, besides those Say It with Pictures already keeps apart. */
  never?: readonly TalkWordId[];
}

export interface Story {
  id: StoryId;
  pages: readonly [TextKey, TextKey, TextKey, TextKey];
  /** How someone feels. The text and picture show it, but never name it. */
  feel?: Moment;
  /** What someone could say. The next page must not depend on the exact words. */
  say?: Moment;
  /** Pictures from other stories that could not come third here. */
  notThird: readonly PageRef[];
  why: { question: TextKey; answer: TextKey; wrong: readonly [TextKey, TextKey] };
}

export const STORIES: readonly Story[] = [
  {
    id: 'teddy',
    pages: [
      'It is bedtime. Mia cannot find her teddy.',
      'She looks under the bed. No teddy!',
      'Dad finds Teddy in the laundry basket.',
      'Mia hugs Teddy and falls asleep.',
    ],
    feel: { page: 1, who: 'Mia', answer: 'sad', never: ['tired'] },
    say: { page: 1, who: 'Mia', answer: 'help' },
    notThird: [['puppy', 1], ['ball', 2], ['thirsty', 3], ['knee', 2]],
    why: { question: 'Why was Mia sad?', answer: 'Her teddy was lost.', wrong: ['Dad was angry.', 'She was hungry.'] },
  },
  {
    id: 'swing',
    pages: [
      'Leo is on the swing. Mia wants to swing too.',
      'Mia asks Leo. He stops the swing.',
      'Leo gets off, and Mia climbs on.',
      'Leo gives her a push. Up she goes!',
    ],
    feel: { page: 3, who: 'Mia', answer: 'happy', never: ['scared'] },
    say: { page: 0, who: 'Mia', answer: 'turn' },
    notThird: [['birthday', 2], ['storm', 3], ['puppy', 1], ['picnic', 3]],
    why: {
      question: 'Why did Leo stop the swing?',
      answer: 'Mia asked for a turn.',
      wrong: ['It started to rain.', 'The swing broke.'],
    },
  },
  {
    id: 'tower',
    pages: [
      'Mia builds a tall tower.',
      'Leo runs past and bumps it. Crash! Mia stamps her foot.',
      'Leo helps to pick up the blocks.',
      'Together they build an even taller tower.',
    ],
    feel: { page: 1, who: 'Mia', answer: 'angry' },
    say: { page: 1, who: 'Leo', answer: 'sorry' },
    notThird: [['thirsty', 2], ['storm', 1], ['rain', 1], ['picnic', 0]],
    why: {
      question: 'Why did the tower fall?',
      answer: 'Leo bumped into it.',
      wrong: ['The wind blew it over.', 'Mia kicked it.'],
    },
  },
  {
    id: 'knee',
    pages: [
      'Leo runs fast in the park.',
      'He trips and falls. Ouch! His knee is scraped.',
      'Grandma puts a bandage on his knee.',
      'Soon Leo is playing again.',
    ],
    feel: { page: 1, who: 'Leo', answer: 'hurt' },
    say: { page: 1, who: 'Mia', answer: 'okay' },
    notThird: [['swing', 2], ['birthday', 2], ['tower', 3], ['puppy', 0]],
    why: {
      question: 'Why did Leo need a bandage?',
      answer: 'He fell and scraped his knee.',
      wrong: ['A bee stung him.', 'He cut his finger.'],
    },
  },
  {
    id: 'rain',
    pages: [
      'Mia goes for a walk. A gray cloud comes.',
      'Rain pours down. Mia is wet and shivering.',
      'Leo shares his big umbrella with her.',
      'At home they drink warm cocoa.',
    ],
    feel: { page: 1, who: 'Mia', answer: 'cold', never: ['tired', 'angry'] },
    say: { page: 2, who: 'Mia', answer: 'thanks' },
    notThird: [['tower', 0], ['picnic', 2], ['ball', 0], ['swing', 3]],
    why: {
      question: 'Why was Mia so wet?',
      answer: 'She was out in the rain.',
      wrong: ['She fell into a pool.', 'She was having a bath.'],
    },
  },
  {
    id: 'birthday',
    pages: [
      'Mom bakes a cake for Leo’s birthday.',
      'Mia brings a big present. Leo cannot stop jumping!',
      'Leo blows out the candles.',
      'The party is over, and Mia is going home.',
    ],
    feel: { page: 1, who: 'Leo', answer: 'excited', never: ['hungry'] },
    say: { page: 3, who: 'Mia', answer: 'bye' },
    notThird: [['knee', 2], ['puppy', 1], ['shoes', 1], ['teddy', 1]],
    why: {
      question: 'Why did Mom bake a cake?',
      answer: 'It was Leo’s birthday.',
      wrong: ['Mia was sick.', 'It was raining.'],
    },
  },
  {
    id: 'storm',
    pages: [
      'Leo is in bed. It is raining outside.',
      'Boom! Thunder! Leo pulls up his blanket.',
      'Mom comes and holds his hand.',
      'The storm goes away, and Leo falls asleep.',
    ],
    feel: { page: 1, who: 'Leo', answer: 'scared', never: ['tired', 'cold'] },
    notThird: [['swing', 0], ['picnic', 3], ['ball', 2], ['thirsty', 0]],
    why: {
      question: 'Why did Mom come to Leo?',
      answer: 'The thunder scared him.',
      wrong: ['He was late for school.', 'He wanted his ball.'],
    },
  },
  {
    id: 'picnic',
    pages: [
      'Mia and Dad walk up a long hill.',
      'At the top, Mia’s tummy rumbles.',
      'Her lunch box is stuck. She pulls and pulls.',
      'Dad opens it, and they eat their sandwiches.',
    ],
    feel: { page: 1, who: 'Mia', answer: 'hungry', never: ['tired', 'hot'] },
    say: { page: 2, who: 'Mia', answer: 'help' },
    notThird: [['storm', 2], ['tower', 1], ['puppy', 2], ['birthday', 0]],
    why: {
      question: 'Why did Mia pull and pull?',
      answer: 'Her lunch box was stuck.',
      wrong: ['Her boots were too small.', 'Dad was asleep.'],
    },
  },
  {
    id: 'ball',
    pages: [
      'Leo sits all alone in the park.',
      'Mia comes by with her ball.',
      'They kick the ball all afternoon.',
      'The sun goes down. Leo yawns and rubs his eyes.',
    ],
    feel: { page: 3, who: 'Leo', answer: 'tired', never: ['thirsty', 'hot', 'hungry', 'happy'] },
    say: { page: 1, who: 'Mia', answer: 'join' },
    notThird: [['teddy', 3], ['rain', 2], ['birthday', 2], ['puppy', 3]],
    why: {
      question: 'Why was Leo not alone any more?',
      answer: 'Mia played with him.',
      wrong: ['He went to school.', 'He found a puppy.'],
    },
  },
  {
    id: 'puppy',
    pages: [
      'Pip the puppy rolls in the mud.',
      'Leo washes Pip in the tub.',
      'Pip shakes. Water flies all over Leo!',
      'Leo dries Pip with a towel. All clean!',
    ],
    say: { page: 2, who: 'Leo', answer: 'stop' },
    notThird: [['tower', 2], ['shoes', 3], ['storm', 3], ['swing', 1]],
    why: {
      question: 'Why did Leo wash Pip?',
      answer: 'Pip was muddy.',
      wrong: ['Pip was hungry.', 'Pip was asleep.'],
    },
  },
  {
    id: 'thirsty',
    pages: [
      'Mia runs and plays in the sun.',
      'Her mouth is dry, and her bottle is empty.',
      'Leo is standing in front of the water tap.',
      'Leo moves, and Mia has a long drink.',
    ],
    feel: { page: 1, who: 'Mia', answer: 'thirsty', never: ['tired', 'angry'] },
    say: { page: 2, who: 'Mia', answer: 'excuse' },
    notThird: [['teddy', 2], ['birthday', 1], ['tower', 3], ['storm', 1]],
    why: {
      question: 'Why did Mia go to the water tap?',
      answer: 'Her bottle was empty.',
      wrong: ['Her hands were dirty.', 'Her shoes were muddy.'],
    },
  },
  {
    id: 'shoes',
    pages: [
      'Mia and Leo leave for school.',
      'Leo’s shoe comes undone. Mia walks on ahead.',
      'Mia stops, and Leo ties his shoe.',
      'They walk into school together.',
    ],
    say: { page: 1, who: 'Leo', answer: 'wait' },
    notThird: [['storm', 3], ['puppy', 2], ['picnic', 3], ['teddy', 0]],
    why: {
      question: 'Why did Mia stop?',
      answer: 'Leo had to tie his shoe.',
      wrong: ['She forgot her bag.', 'The school was closed.'],
    },
  },
];

export const storyOf = (id: StoryId): Story => STORIES.find((s) => s.id === id)!;
