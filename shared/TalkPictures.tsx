import type { ReactNode } from 'react';
import type { TextKey } from './i18n';

/**
 * Words a child can point at, each with a picture. Pictures are the device's own emoji, sometimes with a
 * smaller one in the corner, or drawn below when no emoji is clear. Only emoji from 2018 or earlier, so
 * older tablets have them.
 */
interface TalkWord {
  label: TextKey;
  emoji?: string;
  corner?: string;
}

export const TALK_WORDS = {
  // People
  me: { label: 'I' },
  you: { label: 'You' },
  friend: { label: 'Friend', emoji: '👫' },
  boy: { label: 'Boy', emoji: '👦' },
  girl: { label: 'Girl', emoji: '👧' },
  baby: { label: 'Baby', emoji: '👶' },
  mom: { label: 'Mom', emoji: '👩' },
  dad: { label: 'Dad', emoji: '👨' },
  grandma: { label: 'Grandma', emoji: '👵' },
  grandpa: { label: 'Grandpa', emoji: '👴' },
  teacher: { label: 'Teacher', emoji: '👩‍🏫' },
  doctor: { label: 'Doctor', emoji: '👩‍⚕️' },
  // Things to do
  want: { label: 'Want', emoji: '🤲' },
  like: { label: 'Like', emoji: '👍' },
  not: { label: 'Not', emoji: '🚫' },
  go: { label: 'Go', emoji: '➡️' },
  see: { label: 'See', emoji: '👀' },
  play: { label: 'Play', emoji: '🧸' },
  eat: { label: 'Eat', emoji: '🍽️' },
  drink: { label: 'Drink', emoji: '🥤' },
  run: { label: 'Run', emoji: '🏃' },
  climb: { label: 'Climb', emoji: '🧗' },
  swim: { label: 'Swim', emoji: '🏊' },
  dance: { label: 'Dance', emoji: '💃' },
  sing: { label: 'Sing', emoji: '🎤' },
  draw: { label: 'Draw', emoji: '🖍️' },
  read: { label: 'Read', emoji: '📖' },
  sleep: { label: 'Sleep', emoji: '🛏️' },
  hug: { label: 'Hug', emoji: '🤗' },
  // Things
  water: { label: 'Water', emoji: '💧' },
  apple: { label: 'Apple', emoji: '🍎' },
  ball: { label: 'Ball', emoji: '⚽' },
  bird: { label: 'Bird', emoji: '🐦' },
  sun: { label: 'Sun', emoji: '☀️' },
  milk: { label: 'Milk', emoji: '🥛' },
  snack: { label: 'Snack', emoji: '🍪' },
  book: { label: 'Book', emoji: '📕' },
  music: { label: 'Music', emoji: '🎵' },
  swing: { label: 'Swing' },
  slide: { label: 'Slide' },
  seesaw: { label: 'Seesaw' },
  // Places
  bathroom: { label: 'Bathroom', emoji: '🚽' },
  home: { label: 'Home', emoji: '🏠' },
  school: { label: 'School', emoji: '🏫' },
  park: { label: 'Park', emoji: '🌳' },
  beach: { label: 'Beach', emoji: '🏖️' },
  hospital: { label: 'Hospital', emoji: '🏥' },
  // Times
  morning: { label: 'Morning', emoji: '🌅' },
  night: { label: 'Night', emoji: '🌙' },
  summer: { label: 'Summer', emoji: '🌻' },
  winter: { label: 'Winter', emoji: '❄️' },
  now: { label: 'Now', emoji: '⏰' },
  later: { label: 'Later', emoji: '⏳' },
  // Feelings
  happy: { label: 'Happy', emoji: '😊' },
  sad: { label: 'Sad', emoji: '😢' },
  angry: { label: 'Angry', emoji: '😠' },
  tired: { label: 'Tired', emoji: '😴' },
  hurt: { label: 'Hurt', emoji: '🤕' },
  hungry: { label: 'Hungry', emoji: '😟', corner: '🍽️' },
  thirsty: { label: 'Thirsty', emoji: '😟', corner: '🥤' },
  hot: { label: 'Hot', emoji: '🥵' },
  cold: { label: 'Cold', emoji: '🥶' },
  scared: { label: 'Scared', emoji: '😨' },
  excited: { label: 'Excited', emoji: '🤩' },
  sick: { label: 'Sick', emoji: '🤒' },
  loud: { label: 'Too loud', emoji: '🙉' },
  // Things to say
  hi: { label: 'Hi!', emoji: '👋' },
  bye: { label: 'Bye!', emoji: '👋', corner: '🏠' },
  sorry: { label: 'Sorry', emoji: '😔', corner: '❤️' },
  thanks: { label: 'Thank you', emoji: '😊', corner: '🎁' },
  help: { label: 'Help me, please', emoji: '🆘' },
  stop: { label: 'Stop!', emoji: '🛑' },
  join: { label: 'Want to play?', emoji: '⚽', corner: '❓' },
  okay: { label: 'Are you OK?', emoji: '🤕', corner: '❓' },
  turn: { label: 'Can I have a turn?', emoji: '🔄' },
  wait: { label: 'Wait for me!', emoji: '✋' },
  excuse: { label: 'Excuse me', emoji: '🙋' },
  please: { label: 'Please', emoji: '🙏' },
  yes: { label: 'Yes', emoji: '✅' },
  no: { label: 'No', emoji: '❌' },
  more: { label: 'More', emoji: '➕' },
  done: { label: 'All done', emoji: '🏁' },
  // Questions
  who: { label: 'Who', emoji: '👤', corner: '❓' },
  what: { label: 'What', emoji: '📦', corner: '❓' },
  where: { label: 'Where', emoji: '📍', corner: '❓' },
  when: { label: 'When', emoji: '🕐', corner: '❓' },
  why: { label: 'Why', emoji: '🤔', corner: '❓' },
  how: { label: 'How', emoji: '🔧', corner: '❓' },
  // Only for finding in Say It with Pictures, not on the Talking Board
  dog: { label: 'Dog', emoji: '🐶' },
  cat: { label: 'Cat', emoji: '🐱' },
  fish: { label: 'Fish', emoji: '🐟' },
  duck: { label: 'Duck', emoji: '🦆' },
  car: { label: 'Car', emoji: '🚗' },
  bus: { label: 'Bus', emoji: '🚌' },
  train: { label: 'Train', emoji: '🚂' },
  boat: { label: 'Boat', emoji: '⛵' },
  banana: { label: 'Banana', emoji: '🍌' },
  bread: { label: 'Bread', emoji: '🍞' },
  cake: { label: 'Cake', emoji: '🎂' },
  hat: { label: 'Hat', emoji: '👒' },
  shoes: { label: 'Shoes', emoji: '👟' },
  flower: { label: 'Flower', emoji: '🌸' },
  rain: { label: 'Rain', emoji: '🌧️' },
  umbrella: { label: 'Umbrella', emoji: '☂️' },
} as const satisfies Record<string, TalkWord>;

export type TalkWordId = keyof typeof TALK_WORDS;

/** Words the Talking Board leaves out, to keep it short. */
export const NOT_ON_BOARD: readonly TalkWordId[] = [
  'dog', 'cat', 'fish', 'duck', 'car', 'bus', 'train', 'boat',
  'banana', 'bread', 'cake', 'hat', 'shoes', 'flower', 'rain', 'umbrella',
];

const DRAWN: Partial<Record<TalkWordId, ReactNode>> = {
  me: (
    <>
      <path d="M11 45 V37 A13 12 0 0 1 37 37 V45 Z" fill="#5b8def" />
      <circle cx="24" cy="15" r="9" fill="#f7d9a8" />
      <path d="M45 24 C45 33 38 36 29 36 M34 31 L28 36 L34 41" fill="none" stroke="#e07a5f" strokeWidth="4" />
    </>
  ),
  you: (
    <>
      <path d="M2 45 V41 A7 7 0 0 1 16 41 V45 Z" fill="#c9c2b8" />
      <circle cx="9" cy="28" r="5" fill="#e6e0d6" />
      <path d="M25 45 V37 A10 10 0 0 1 45 37 V45 Z" fill="#5b8def" />
      <circle cx="35" cy="17" r="8" fill="#f7d9a8" />
      <path d="M7 14 H20 M15 8 L21 14 L15 20" fill="none" stroke="#e07a5f" strokeWidth="4" />
    </>
  ),
  swing: (
    <>
      <path d="M12 6 L5 44 M12 6 L18 44 M36 6 L30 44 M36 6 L43 44" fill="none" stroke="#5b8def" strokeWidth="3" />
      <path d="M8 6 H40" stroke="#5b8def" strokeWidth="5" />
      <path d="M20 7 V31 M28 7 V31" fill="none" />
      <rect x="16" y="30" width="16" height="5" rx="2" fill="#e07a5f" />
    </>
  ),
  slide: (
    <>
      <path d="M8 14 V44 M17 14 V44 M8 22 H17 M8 30 H17 M8 38 H17" fill="none" stroke="#5b8def" strokeWidth="3" />
      <path d="M7 10 H18 C26 12 28 36 45 37 V43 C24 43 22 20 16 17 H7 Z" fill="#eab308" />
    </>
  ),
  seesaw: (
    <>
      <path d="M24 26 L33 43 H15 Z" fill="#5b8def" />
      <path d="M4 35 L44 15" fill="none" stroke="#e07a5f" strokeWidth="6" />
      <path d="M11 31 V23 M37 18 V10" fill="none" strokeWidth="3" />
    </>
  ),
};

export function TalkPicture({ id, size }: { id: TalkWordId; size: number }) {
  const word: TalkWord = TALK_WORDS[id];
  if (!word.emoji) {
    return (
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {DRAWN[id]}
      </svg>
    );
  }
  return (
    <span className="talk-emoji" style={{ width: size, height: size, fontSize: size * 0.8 }} aria-hidden="true">
      {word.emoji}
      {word.corner && <span className="talk-emoji-corner">{word.corner}</span>}
    </span>
  );
}

/** Whether a word has something to show; checked by the tests. */
export const hasPicture = (id: TalkWordId): boolean => !!((TALK_WORDS[id] as TalkWord).emoji || DRAWN[id]);
