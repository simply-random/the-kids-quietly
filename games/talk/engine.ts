import { joinList, t, type TextKey } from '../../shared/i18n';
import { TALK_WORDS, type TalkWordId } from '../../shared/TalkPictures';

/** Level 1: words that a single picture shows plainly. */
export const FIND_WORDS: readonly TalkWordId[] = [
  'swing', 'slide', 'seesaw', 'ball', 'sun', 'water', 'apple', 'bird', 'bathroom', 'home', 'school', 'baby',
  'eat', 'drink', 'run', 'climb', 'swim', 'sing', 'read', 'sleep', 'hug', 'happy', 'sad', 'angry', 'stop',
  'milk', 'book', 'snack', 'beach', 'dance', 'draw',
  'dog', 'cat', 'fish', 'duck', 'car', 'bus', 'train', 'boat', 'banana', 'bread', 'cake', 'hat', 'shoes', 'flower',
  'rain', 'umbrella',
];

/** Pictures that could each be taken for the other's word. */
const ALIKE: readonly (readonly TalkWordId[])[] = [
  ['water', 'drink', 'thirsty', 'milk'],
  ['water', 'rain', 'umbrella'],
  ['water', 'swim', 'fish', 'boat', 'beach'],
  ['eat', 'apple', 'hungry', 'snack', 'banana', 'bread', 'cake'],
  ['sleep', 'tired', 'night'],
  ['home', 'school', 'hospital'],
  ['happy', 'hug', 'excited', 'like'],
  ['run', 'climb', 'go'],
  ['ball', 'play', 'join'],
  ['stop', 'not'],
  ['sun', 'summer', 'hot', 'morning', 'beach'],
  ['summer', 'flower'],
  ['bird', 'duck'],
  ['car', 'bus', 'train', 'go'],
  ['sing', 'dance', 'music'],
  ['see', 'read'],
  ['read', 'book'],
];
export const isAlike = (a: TalkWordId, b: TalkWordId): boolean => ALIKE.some((g) => g.includes(a) && g.includes(b));

export interface Scene {
  answer: TalkWordId;
  scenes: readonly TextKey[];
  /** Others that could also be right here, so they are never offered beside it. */
  never: readonly TalkWordId[];
}

/** Level 2: how someone might feel. */
export const FEELINGS: readonly Scene[] = [
  {
    answer: 'happy',
    scenes: [
      'Someone you love gives you a big hug.',
      'You finish a hard puzzle all by yourself.',
      'Grandma reads you your favorite story.',
      'A friend saves you a seat right beside them.',
      'You and a friend build a tall tower together.',
    ],
    never: ['excited', 'tired'],
  },
  {
    answer: 'sad',
    scenes: [
      'Your best friend is moving far away.',
      'You lost your favorite toy.',
      'Your balloon floats away into the sky.',
      'You miss Dad while he is away.',
      'A toy you love is broken.',
    ],
    never: ['angry', 'scared', 'hurt'],
  },
  {
    answer: 'angry',
    scenes: [
      'Someone knocked your tower down on purpose.',
      'Someone took your toy and will not give it back.',
      'Someone draws all over your picture and laughs.',
      'Someone pushes in front of you at the slide.',
      'Someone keeps calling you a name you do not like.',
    ],
    never: ['sad', 'hurt', 'scared'],
  },
  {
    answer: 'tired',
    scenes: [
      'It is very late and you keep yawning.',
      'You can hardly keep your eyes open.',
      'It is bedtime and your eyes are closing.',
      'You woke up much too early and want to go back to bed.',
      'You are falling asleep in the car.',
    ],
    never: [],
  },
  {
    answer: 'hurt',
    scenes: [
      'You fell and scraped your knee.',
      'You bumped your head on the table.',
      'You pinched your finger in the door.',
      'A bee stung your arm.',
      'You stepped on something sharp.',
    ],
    never: ['sad', 'angry', 'scared'],
  },
  {
    answer: 'hungry',
    scenes: [
      'Your tummy is rumbling and it is almost lunchtime.',
      'You smell dinner and cannot wait to eat.',
      'You did not eat breakfast and want some food.',
      'You ask for a snack because your tummy feels empty.',
      'You see sandwiches and want to take a big bite.',
    ],
    never: ['thirsty', 'excited', 'happy'],
  },
  {
    answer: 'thirsty',
    scenes: [
      'Your mouth is dry and you want some water.',
      'Your water bottle is empty and you need a drink.',
      'You ate salty crackers and now you want a drink.',
      'You ask for a big cup of water.',
      'You gulp down your water and ask for more.',
    ],
    never: ['hungry', 'hot', 'sad'],
  },
  {
    answer: 'hot',
    scenes: [
      'You are wearing a thick coat in the bright sun.',
      'It is a summer day and your face is sweating.',
      'You want to sit in the shade because the sun is so strong.',
      'You take off your sweater because you are sweating.',
      'You want a fan to cool you down.',
    ],
    never: ['thirsty', 'tired', 'happy'],
  },
  {
    answer: 'cold',
    scenes: [
      'It is snowing and you forgot your coat.',
      'You are shivering and your hands feel like ice.',
      'You want your mittens because the wind is icy.',
      'You just got out of the pool and your teeth are chattering.',
      'You hold a snowball with no gloves on.',
    ],
    never: ['sad', 'scared', 'hurt', 'excited', 'happy'],
  },
  {
    answer: 'scared',
    scenes: [
      'You hear a strange noise in the dark.',
      'A big dog barks at you and you want to hide.',
      'Thunder booms and you want to hold someone’s hand.',
      'You cannot see your grown-up in the store.',
      'You think there is a monster in the closet.',
    ],
    never: ['sad', 'angry', 'hurt', 'excited'],
  },
  {
    answer: 'excited',
    scenes: [
      'Your birthday party is tomorrow!',
      'You are about to go on a big trip you have waited for.',
      'You are going to the zoo today!',
      'You are about to open a present.',
      'Your cousins are coming to play and you keep jumping up and down.',
    ],
    never: ['happy', 'scared', 'tired'],
  },
];

/** Level 3: what to say. */
export const SAYINGS: readonly Scene[] = [
  {
    answer: 'hi',
    scenes: [
      'Your friend has just arrived.',
      'You meet your teacher in the morning.',
      'Grandpa comes to the door to visit you.',
      'You see your friend at preschool in the morning.',
      'A neighbor smiles and waves when you come outside.',
    ],
    never: ['join', 'excuse', 'okay', 'bye'],
  },
  {
    answer: 'bye',
    scenes: [
      'You are going home and your friend is staying.',
      'Grandma is leaving after a visit.',
      'Preschool is over and you are leaving your teacher.',
      'Dad is going to work.',
      'The party is over and you are going home.',
    ],
    never: ['hi', 'thanks', 'wait'],
  },
  {
    answer: 'sorry',
    scenes: [
      'You bumped into a friend by accident.',
      'You spilled juice on a friend’s picture.',
      'You stepped on someone’s foot by mistake.',
      'You knocked over a friend’s blocks by accident.',
      'You splashed your friend and they did not like it.',
    ],
    never: ['okay', 'excuse', 'help'],
  },
  {
    answer: 'thanks',
    scenes: [
      'A friend shares a snack with you.',
      'Someone holds the door open for you.',
      'Grandma gives you a present.',
      'A friend picks up the hat you dropped.',
      'Dad makes you your favorite dinner.',
    ],
    never: ['hi', 'excuse', 'bye'],
  },
  {
    answer: 'help',
    scenes: [
      'You cannot open your lunch box.',
      'Your shoelace is stuck in a knot.',
      'You cannot reach the toy on the high shelf.',
      'You cannot zip up your coat.',
      'You cannot put your boots on by yourself.',
    ],
    never: ['excuse', 'stop', 'wait'],
  },
  {
    answer: 'stop',
    scenes: [
      'Someone keeps pushing you and you do not like it.',
      'Someone is tickling you and you do not want it.',
      'Someone keeps splashing you and you do not like it.',
      'Someone is pulling your hair.',
      'Someone is about to step on your drawing.',
    ],
    never: ['help', 'excuse', 'wait'],
  },
  {
    answer: 'join',
    scenes: [
      'A child is alone and would like someone to play with.',
      'You want a friend to kick the ball with you.',
      'You have a ball and your friend has nothing to do.',
      'A new child at preschool is sitting alone.',
      'You want a friend to build a tower with you.',
    ],
    never: ['hi', 'okay', 'turn', 'excuse', 'help'],
  },
  {
    answer: 'okay',
    scenes: [
      'A friend falls off the swing.',
      'Your friend is crying and you want to know why.',
      'A child trips and falls on the playground.',
      'Your friend bumped their head.',
      'Your little cousin looks sad and is holding one knee.',
    ],
    never: ['sorry', 'help', 'hi', 'join', 'stop'],
  },
  {
    answer: 'turn',
    scenes: [
      'Your friend is on the swing and you would like to go next.',
      'A friend is playing with the train and you would like to try it.',
      'A friend is riding a bike and you would like to ride it too.',
      'Everyone has played the drum and you have not yet.',
      'A child has the bucket and you would like to play with it next.',
    ],
    never: ['join', 'excuse', 'stop', 'hi', 'wait', 'help'],
  },
  {
    answer: 'wait',
    scenes: [
      'Your friends are running ahead and you cannot keep up.',
      'Your friends are leaving while you tie your shoe.',
      'Your friends are going outside and you are still putting on your coat.',
      'Mom is walking too fast for you.',
      'Your friends are going up the stairs and you are far behind.',
    ],
    never: ['stop', 'help', 'bye', 'excuse'],
  },
  {
    answer: 'excuse',
    scenes: [
      'Two grown-ups are talking and you need to ask something.',
      'Someone is standing in your way.',
      'You need to walk past someone on a narrow path.',
      'Your teacher is talking to someone and you need the bathroom.',
      'You want to get to your seat and people are in the way.',
    ],
    never: ['hi', 'help', 'sorry', 'stop', 'wait', 'turn', 'join'],
  },
];

export type MessageKind = 'want' | 'feel' | 'like' | 'not' | 'ask';
export interface Message {
  kind: MessageKind;
  goal: TextKey;
  /** The picture words in order. The order has to be right in every language the app speaks. */
  words: readonly TalkWordId[];
  sentence: TextKey;
}

/** Level 4: turn what you mean into pictures. "Say that you…" becomes "I…". */
export const MESSAGES: readonly Message[] = [
  { kind: 'want', goal: 'Say that you want water.', words: ['me', 'want', 'water'], sentence: 'I want water.' },
  { kind: 'want', goal: 'Say that you want to play.', words: ['me', 'want', 'play'], sentence: 'I want to play.' },
  { kind: 'want', goal: 'Say that you want to go to the park.', words: ['me', 'want', 'go', 'park'], sentence: 'I want to go to the park.' },
  { kind: 'want', goal: 'Say that your friend wants to swim.', words: ['friend', 'want', 'swim'], sentence: 'My friend wants to swim.' },
  { kind: 'feel', goal: 'Say that you are tired.', words: ['me', 'tired'], sentence: 'I am tired.' },
  { kind: 'feel', goal: 'Say that you are hurt.', words: ['me', 'hurt'], sentence: 'I am hurt.' },
  { kind: 'feel', goal: 'Say that your friend is sad.', words: ['friend', 'sad'], sentence: 'My friend is sad.' },
  { kind: 'feel', goal: 'Say that your friend is cold.', words: ['friend', 'cold'], sentence: 'My friend is cold.' },
  { kind: 'like', goal: 'Say that you like the slide.', words: ['me', 'like', 'slide'], sentence: 'I like the slide.' },
  { kind: 'like', goal: 'Say that you like to climb.', words: ['me', 'like', 'climb'], sentence: 'I like to climb.' },
  { kind: 'like', goal: 'Say that your friend likes the swing.', words: ['friend', 'like', 'swing'], sentence: 'My friend likes the swing.' },
  { kind: 'not', goal: 'Say that you do not want to sleep.', words: ['me', 'not', 'want', 'sleep'], sentence: 'I do not want to sleep.' },
  { kind: 'not', goal: 'Say that you do not like the seesaw.', words: ['me', 'not', 'like', 'seesaw'], sentence: 'I do not like the seesaw.' },
  { kind: 'not', goal: 'Say that you do not want to run.', words: ['me', 'not', 'want', 'run'], sentence: 'I do not want to run.' },
  { kind: 'ask', goal: 'Ask a friend if they want an apple.', words: ['you', 'want', 'apple'], sentence: 'Do you want an apple?' },
  { kind: 'ask', goal: 'Ask a friend if they see the bird.', words: ['you', 'see', 'bird'], sentence: 'Do you see the bird?' },
  { kind: 'ask', goal: 'Ask a friend if they like to dance.', words: ['you', 'like', 'dance'], sentence: 'Do you like to dance?' },
  { kind: 'ask', goal: 'Ask a friend if they want to go to school.', words: ['you', 'want', 'go', 'school'], sentence: 'Do you want to go to school?' },
];

export const QUESTIONS = {
  who: 'Who is in the story?',
  where: 'Where are they?',
  what: 'What are they doing?',
  when: 'When does it happen?',
  how: 'How do they feel?',
} as const satisfies Record<string, TextKey>;
export type QuestionKind = keyof typeof QUESTIONS;
const QUESTION_KINDS = Object.keys(QUESTIONS) as QuestionKind[];

/** Level 5: every picture offered is in the story, so only the question word settles it. */
export const STORIES: readonly ({ text: TextKey } & Record<QuestionKind, TalkWordId>)[] = [
  { text: 'It is morning. A boy is climbing at the park. He is excited.', when: 'morning', who: 'boy', what: 'climb', where: 'park', how: 'excited' },
  { text: 'It is night. Grandma is reading at home. She is cold.', when: 'night', who: 'grandma', what: 'read', where: 'home', how: 'cold' },
  { text: 'It is winter. A girl is running at school. She is thirsty.', when: 'winter', who: 'girl', what: 'run', where: 'school', how: 'thirsty' },
  { text: 'It is summer. Dad is swimming at the beach. He is happy.', when: 'summer', who: 'dad', what: 'swim', where: 'beach', how: 'happy' },
  { text: 'It is morning. The teacher is singing at school. She is happy.', when: 'morning', who: 'teacher', what: 'sing', where: 'school', how: 'happy' },
  { text: 'It is summer. A girl is dancing at the park. She is thirsty.', when: 'summer', who: 'girl', what: 'dance', where: 'park', how: 'thirsty' },
  { text: 'It is night. The doctor is eating at the hospital. She is tired.', when: 'night', who: 'doctor', what: 'eat', where: 'hospital', how: 'tired' },
  { text: 'It is summer. Grandpa is reading at the beach. He is tired.', when: 'summer', who: 'grandpa', what: 'read', where: 'beach', how: 'tired' },
  { text: 'It is winter. Mom is drawing at home. She is happy.', when: 'winter', who: 'mom', what: 'draw', where: 'home', how: 'happy' },
  { text: 'It is winter. A boy is drawing at the hospital. He is hurt.', when: 'winter', who: 'boy', what: 'draw', where: 'hospital', how: 'hurt' },
  { text: 'It is morning. Dad is running at the beach. He is hungry.', when: 'morning', who: 'dad', what: 'run', where: 'beach', how: 'hungry' },
  { text: 'It is night. Mom is dancing at home. She is excited.', when: 'night', who: 'mom', what: 'dance', where: 'home', how: 'excited' },
];

export interface TalkRound {
  tier: number;
  /** find: hear it, tap it · feel, say: what fits · build: a message in order · answer: a question about a story */
  mode: 'find' | 'feel' | 'say' | 'build' | 'answer';
  /** What was practiced, and what comes back later if it was missed. */
  key: string;
  /** What is happening, or what to say. */
  scene?: string;
  prompt: string;
  choices: TalkWordId[];
  /** The right pictures, in order. One, except when building a message. */
  answer: readonly TalkWordId[];
  spokenPrompt: string;
  /** Read aloud once solved. */
  spokenAnswer: string;
}

const label = (id: TalkWordId) => t(TALK_WORDS[id].label);

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** `previous` keeps the same thing from coming up twice in a row; `want` is an earlier round's key to ask again. */
export function generateTalkRound(
  tier: number,
  previous?: Pick<TalkRound, 'key' | 'scene'>,
  rng: () => number = Math.random,
  want?: string,
): TalkRound {
  const clamped = Math.max(1, Math.min(5, tier));
  const pick = <T,>(all: readonly T[]): T => all[Math.floor(rng() * all.length)];
  /** The wanted ones if there are any, otherwise anything but the last one. */
  const choose = <T,>(all: readonly T[], keyOf: (x: T) => string): T => {
    const wanted = all.filter((x) => keyOf(x) === want);
    return pick(wanted.length ? wanted : all.filter((x) => keyOf(x) !== previous?.key));
  };
  const fill = (start: readonly TalkWordId[], pool: readonly TalkWordId[], total: number, never: readonly TalkWordId[] = []) => {
    const out = [...start];
    for (const id of shuffle(pool, rng)) {
      if (out.length < total && !out.includes(id) && !never.includes(id) && !out.some((o) => isAlike(o, id))) out.push(id);
    }
    return shuffle(out, rng);
  };

  if (clamped === 1) {
    const id = choose(FIND_WORDS, (w) => w);
    return {
      tier: 1,
      mode: 'find',
      key: id,
      prompt: t('Find the picture'),
      choices: fill([id], FIND_WORDS, 3),
      answer: [id],
      spokenPrompt: t('Find this: {word}', { word: label(id) }),
      spokenAnswer: label(id),
    };
  }

  if (clamped <= 3) {
    const all = clamped === 2 ? FEELINGS : SAYINGS;
    const entry = choose(all, (s) => s.answer);
    const scene = t(pick(entry.scenes));
    const prompt = clamped === 2 ? t('How might you feel?') : t('What could you say?');
    const choices = fill([entry.answer], all.map((s) => s.answer), 3, entry.never);
    return {
      tier: clamped,
      mode: clamped === 2 ? 'feel' : 'say',
      key: entry.answer,
      scene,
      prompt,
      choices,
      answer: [entry.answer],
      // The choices are read out too, for children who cannot read them yet.
      spokenPrompt: `${scene} ${prompt} ${joinList(choices.map(label))}`,
      spokenAnswer: label(entry.answer),
    };
  }

  if (clamped === 4) {
    const message = choose(MESSAGES, (m) => m.kind);
    const spare = [...new Set(MESSAGES.flatMap((m) => m.words))];
    // Messages with "I" always offer "you" too, and the other way round: choosing between them is the lesson.
    const other: TalkWordId = message.words.includes('me') ? 'you' : 'me';
    const goal = t(message.goal);
    return {
      tier: 4,
      mode: 'build',
      key: message.kind,
      scene: goal,
      prompt: t('Tap the pictures in order'),
      choices: fill([...message.words, other], spare, message.words.length + 3),
      answer: message.words,
      spokenPrompt: goal,
      spokenAnswer: t(message.sentence),
    };
  }

  const kind = choose(QUESTION_KINDS, (k) => k);
  const story = pick(STORIES.filter((s) => t(s.text) !== previous?.scene));
  const others = shuffle(QUESTION_KINDS.filter((k) => k !== kind), rng).slice(0, 3);
  const text = t(story.text);
  return {
    tier: 5,
    mode: 'answer',
    key: kind,
    scene: text,
    prompt: t(QUESTIONS[kind]),
    choices: shuffle([kind, ...others].map((k) => story[k]), rng),
    answer: [story[kind]],
    spokenPrompt: `${text} ${t(QUESTIONS[kind])}`,
    spokenAnswer: label(story[kind]),
  };
}

export const isRightTap = (round: TalkRound, placed: number, choice: TalkWordId): boolean =>
  round.answer[placed] === choice;
