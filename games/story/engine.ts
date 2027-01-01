import { joinList, t } from '../../shared/i18n';
import { TALK_WORDS, type TalkWordId } from '../../shared/TalkPictures';
import { FEELINGS, isAlike, SAYINGS } from '../talk/engine';
import { STORIES, storyOf, type PageRef, type Story, type StoryId } from './stories';

/** What the child sees, one after another: a page of the story, the question, or their turn to tell it. */
export type Step = { kind: 'page' | 'ask'; page: number } | { kind: 'tell' };

export type Choice =
  | { id: string; kind: 'word'; word: TalkWordId }
  | { id: string; kind: 'picture'; page: PageRef }
  | { id: string; kind: 'text'; text: string };

export interface StoryRound {
  tier: number;
  mode: 'feel' | 'say' | 'next' | 'order' | 'why';
  /** The story, which comes back later if it was missed. */
  key: StoryId;
  steps: readonly Step[];
  prompt: string;
  choices: readonly Choice[];
  /** Ids of the right choices, in order. One, except when putting pictures in order. */
  answer: readonly string[];
}

const MODES = ['feel', 'say', 'next', 'order', 'why'] as const;
const PAGES = [0, 1, 2, 3] as const;

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The whole story, with the question taking the place of page `at`, which it shows too. */
const pausingAt = (at: number): Step[] => PAGES.map((page) => ({ kind: page === at ? 'ask' : 'page', page }));

const picture = ([story, page]: PageRef): Choice => ({ id: `${story}${page}`, kind: 'picture', page: [story, page] });

/** `previous` keeps the same story from coming up twice in a row; `want` is an earlier round's key to ask again. */
export function generateStoryRound(
  tier: number,
  previous?: Pick<StoryRound, 'key'>,
  rng: () => number = Math.random,
  want?: string,
): StoryRound {
  const level = Math.max(1, Math.min(5, tier));
  const mode = MODES[level - 1];
  const able = STORIES.filter((s) => (mode !== 'feel' && mode !== 'say') || s[mode]);
  const wanted = able.filter((s) => s.id === want);
  const from = wanted.length ? wanted : able.filter((s) => s.id !== previous?.key);
  const story: Story = from[Math.floor(rng() * from.length)];
  const base = { tier: level, mode, key: story.id };

  if (mode === 'feel' || mode === 'say') {
    const moment = story[mode]!;
    const pool = mode === 'feel' ? FEELINGS : SAYINGS;
    const never = [...(moment.never ?? []), ...pool.find((s) => s.answer === moment.answer)!.never];
    const words: TalkWordId[] = [moment.answer];
    for (const { answer } of shuffle(pool, rng)) {
      if (words.length < 3 && !never.includes(answer) && !words.some((w) => w === answer || isAlike(w, answer))) words.push(answer);
    }
    const name = t(moment.who);
    return {
      ...base,
      steps: pausingAt(moment.page),
      prompt: mode === 'feel' ? t('How does {name} feel?', { name }) : t('What could {name} say?', { name }),
      choices: shuffle(words, rng).map((word) => ({ id: word, kind: 'word', word })),
      answer: [moment.answer],
    };
  }

  if (mode === 'next') {
    const wrong = shuffle(story.notThird, rng).slice(0, 2);
    return {
      ...base,
      steps: [{ kind: 'page', page: 0 }, { kind: 'ask', page: 1 }, { kind: 'page', page: 2 }, { kind: 'page', page: 3 }],
      prompt: t('What happens next?'),
      choices: shuffle([[story.id, 2] as const, ...wrong], rng).map(picture),
      answer: [`${story.id}2`],
    };
  }

  if (mode === 'order') {
    const answer = PAGES.map((page) => picture([story.id, page]));
    let choices = shuffle(answer, rng);
    // Already in order would be no puzzle.
    if (choices.every((c, i) => c === answer[i])) choices = [...choices].reverse();
    return {
      ...base,
      steps: [{ kind: 'ask', page: 0 }],
      prompt: t('Tap the pictures in order. What happens first?'),
      choices,
      answer: answer.map((c) => c.id),
    };
  }

  const { question, answer, wrong } = story.why;
  return {
    ...base,
    steps: [...PAGES.map((page): Step => ({ kind: 'page', page })), { kind: 'ask', page: 3 }, { kind: 'tell' }],
    prompt: t(question),
    choices: shuffle([answer, ...wrong], rng).map((key) => ({ id: key, kind: 'text', text: t(key) })),
    answer: [answer],
  };
}

export const pageText = (story: StoryId, page: number): string => t(storyOf(story).pages[page]);

/** What is read aloud when a step comes up. Choices in words are read too, for children who cannot read them yet. */
export function spokenStep(round: StoryRound, step: Step): string {
  if (step.kind === 'tell') return t('Now tell the story in your own words.');
  // Putting pictures in order and explaining why come without a page: one would give the order away, the other was just read.
  const told = step.kind === 'page' || (round.mode !== 'order' && round.mode !== 'why') ? pageText(round.key, step.page) : '';
  if (step.kind === 'page') return told;
  const words = round.choices.flatMap((c) => (c.kind === 'word' ? [t(TALK_WORDS[c.word].label)] : c.kind === 'text' ? [c.text] : []));
  return [told, round.prompt, joinList(words)].filter(Boolean).join(' ');
}

export const isRightChoice = (round: StoryRound, placed: number, id: string): boolean => round.answer[placed] === id;
