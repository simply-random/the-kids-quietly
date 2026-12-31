import type { TextKey } from '../../shared/i18n';
import type { TalkWordId } from '../../shared/TalkPictures';

/**
 * The pages of the board. A word keeps its place, so a child can learn where it is: add new ones at the end.
 * The first page holds the words needed most.
 */
export const BOARD_GROUPS = [
  {
    id: 'main',
    label: 'Main',
    words: ['me', 'you', 'want', 'not', 'yes', 'no', 'more', 'done', 'help', 'stop', 'go', 'like', 'eat', 'drink', 'bathroom', 'hurt'],
  },
  {
    id: 'people',
    label: 'People',
    words: ['me', 'you', 'friend', 'mom', 'dad', 'grandma', 'grandpa', 'baby', 'boy', 'girl', 'teacher', 'doctor'],
  },
  {
    id: 'do',
    label: 'Do',
    words: ['want', 'like', 'not', 'go', 'see', 'eat', 'drink', 'play', 'run', 'climb', 'swim', 'dance', 'sing', 'draw', 'read', 'sleep', 'hug'],
  },
  {
    id: 'things',
    label: 'Things',
    words: ['water', 'milk', 'apple', 'snack', 'ball', 'book', 'music', 'swing', 'slide', 'seesaw', 'bird', 'sun'],
  },
  {
    id: 'places',
    label: 'Where & When',
    words: ['home', 'school', 'park', 'beach', 'hospital', 'bathroom', 'now', 'later', 'morning', 'night', 'summer', 'winter'],
  },
  {
    id: 'feelings',
    label: 'Feelings',
    words: ['happy', 'sad', 'angry', 'scared', 'tired', 'hurt', 'sick', 'hungry', 'thirsty', 'hot', 'cold', 'excited', 'loud'],
  },
  { id: 'ask', label: 'Ask', words: ['who', 'what', 'where', 'when', 'why', 'how'] },
  {
    id: 'say',
    label: 'Say',
    words: ['hi', 'bye', 'please', 'thanks', 'sorry', 'excuse', 'join', 'turn', 'wait', 'okay', 'help', 'stop'],
  },
] as const satisfies readonly { id: string; label: TextKey; words: readonly TalkWordId[] }[];

/** Long enough for any sentence, short enough that a held-down finger cannot fill the screen. */
export const MAX_MESSAGE = 16;
