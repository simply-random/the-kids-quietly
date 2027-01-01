import { t as text } from '../../shared/i18n';

export interface ClockTime {
  /** 1 to 12 */
  hour: number;
  /** In fives on the clock, except when reading to the minute. A wrong choice can be any minute, like 4:07 for 4:35. */
  minute: number;
}

export interface ClockRound {
  tier: number;
  /** match: same clock face · hand: the number the short hand points to · read: say the time · later: work out a later time */
  mode: 'match' | 'hand' | 'read' | 'later';
  /** The time on the big clock. */
  shown: ClockTime;
  minutesLater: number;
  answer: ClockTime;
  choices: ClockTime[];
  prompt: string;
  /** What this round teaches, for bringing it back later: an hour, a kind of time, or a kind of sum. */
  key: string;
}

export const timeKey = (t: ClockTime): string => `${t.hour}:${String(t.minute).padStart(2, '0')}`;

export const isSameTime = (a: ClockTime, b: ClockTime): boolean => timeKey(a) === timeKey(b);

export function addMinutes(t: ClockTime, minutes: number): ClockTime {
  const total = ((((t.hour % 12) * 60 + t.minute + minutes) % 720) + 720) % 720;
  return { hour: Math.floor(total / 60) || 12, minute: total % 60 };
}

/** Degrees clockwise from 12. The hour hand creeps on as the minutes pass, like a real clock. */
export function handAngles(t: ClockTime): { hour: number; minute: number } {
  return { hour: (t.hour % 12) * 30 + t.minute / 2, minute: t.minute * 6 };
}

export function sayTime(t: ClockTime): string {
  if (t.minute === 0) return text("{h} o'clock", { h: t.hour });
  if (t.minute === 15) return text('quarter past {h}', { h: t.hour });
  if (t.minute === 30) return text('half past {h}', { h: t.hour });
  if (t.minute === 45) return text('quarter to {h}', { h: addMinutes(t, 60).hour });
  return text(t.minute < 10 ? '{h} oh {m}' : '{h} {m}', { h: t.hour, m: t.minute });
}

/** What a child reads when they mix up the two hands. */
export function swappedHands(t: ClockTime): ClockTime {
  return { hour: Math.round(t.minute / 5) || 12, minute: (t.hour % 12) * 5 };
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const randomInt = (count: number, rng: () => number) => Math.floor(rng() * count);

/** The answer plus the first wrong times that differ from it, from each other, and from `not`. */
function withChoices(answer: ClockTime, wrong: ClockTime[], count: number, rng: () => number, not?: ClockTime) {
  const out = [answer];
  for (const t of wrong) {
    if (out.length < count && !out.some((o) => isSameTime(o, t)) && !(not && isSameTime(not, t))) out.push(t);
  }
  return shuffle(out, rng);
}

/**
 * Tier 1 (Early 3-5): find the matching clock face
 * Tier 2: find the number the short hand points to
 * Tier 3 (Emerging 5-7): read o'clock times
 * Tier 4 (Independent 7-9): read half and quarter hours
 * Tier 5: read times to five minutes
 * Tier 6 (Sharp 9+): read times to the minute
 * Tier 7: work out the time some minutes later
 *
 * `avoid` is the previous round's clock, so it never comes up twice in a row.
 * `want` is an earlier round's key to ask again; anything unknown is ignored.
 */
export function generateClockRound(
  tier: number,
  avoid?: ClockTime,
  rng: () => number = Math.random,
  want?: string,
): ClockRound {
  let round = makeClockRound(tier, avoid, rng);
  // Every key turns up often (at worst one round in twelve), so asking again is quick.
  for (let i = 0; want && round.key !== want && i < 400; i++) round = makeClockRound(tier, avoid, rng);
  return round;
}

/** The first three levels, all on the hour. */
const HOUR_MODES = ['match', 'hand', 'read'] as const;

/** Every five minutes that the level before does not already teach. */
const FIVE_MINUTES = [5, 10, 20, 25, 35, 40, 50, 55];

/** Every minute between the numbers. */
const SINGLE_MINUTES = Array.from({ length: 60 }, (_, i) => i).filter((m) => m % 5);

function makeClockRound(tier: number, avoid: ClockTime | undefined, rng: () => number): ClockRound {
  const clamped = Math.max(1, Math.min(7, tier));
  const minutes =
    clamped <= 3 ? [0]
    : clamped === 4 ? [15, 30, 45]
    : clamped === 5 ? FIVE_MINUTES
    : clamped === 6 ? SINGLE_MINUTES
    : Array.from({ length: 12 }, (_, i) => i * 5);

  let shown: ClockTime;
  do {
    shown = { hour: randomInt(12, rng) + 1, minute: minutes[randomInt(minutes.length, rng)] };
  } while (avoid && isSameTime(shown, avoid));

  if (clamped <= 3) {
    const wrong = shuffle(Array.from({ length: 11 }, (_, i) => addMinutes(shown, (i + 1) * 60)), rng);
    return {
      tier: clamped,
      mode: HOUR_MODES[clamped - 1],
      shown,
      minutesLater: 0,
      answer: shown,
      choices: withChoices(shown, wrong, 3, rng),
      prompt: [
        text('Find the clock that looks the same!'),
        text('Which number does the short hand point to?'),
        text('What time is it?'),
      ][clamped - 1],
      key: timeKey(shown),
    };
  }

  if (clamped === 4) {
    const wrong = [
      ...shuffle([swappedHands(shown), addMinutes(shown, 60), addMinutes(shown, 30)], rng),
      addMinutes(shown, -60),
    ];
    return {
      tier: 4,
      mode: 'read',
      shown,
      minutesLater: 0,
      answer: shown,
      choices: withChoices(shown, wrong, 4, rng),
      prompt: text('What time is it?'),
      key: `:${shown.minute}`,
    };
  }

  if (clamped === 5) {
    const late = shown.minute > 30;
    const wrong = [
      // Late in the hour the short hand is nearly at the next number, so that is the usual slip.
      addMinutes(shown, late ? 60 : -60),
      ...shuffle(
        [
          swappedHands(shown),
          // Reading the number the long hand points to as the minutes.
          { hour: shown.hour, minute: shown.minute / 5 },
          addMinutes(shown, 5),
          addMinutes(shown, -5),
        ],
        rng,
      ),
    ];
    return {
      tier: 5,
      mode: 'read',
      shown,
      minutesLater: 0,
      answer: shown,
      choices: withChoices(shown, wrong, 4, rng),
      prompt: text('What time is it?'),
      key: late ? 'late' : 'early',
    };
  }

  if (clamped === 6) {
    const late = shown.minute > 30;
    const [near, far] = shuffle([addMinutes(shown, 1), addMinutes(shown, -1)], rng);
    return {
      tier: 6,
      mode: 'read',
      shown,
      minutesLater: 0,
      answer: shown,
      // One choice is always a single minute out, so the small marks have to be counted.
      choices: withChoices(
        shown,
        [near, addMinutes(shown, late ? 60 : -60), ...shuffle([far, addMinutes(shown, 5), addMinutes(shown, -5), swappedHands(shown)], rng)],
        4,
        rng,
      ),
      prompt: text('What time is it?'),
      key: late ? 'late-minute' : 'early-minute',
    };
  }

  const minutesLater = (randomInt(9, rng) + 2) * 5; // 10..50
  const answer = addMinutes(shown, minutesLater);
  const wrong = [
    // The easy slip: right minutes, but the hour is one out.
    addMinutes(answer, answer.hour === shown.hour ? 60 : -60),
    ...shuffle([addMinutes(answer, 5), addMinutes(answer, -5), addMinutes(answer, 10), addMinutes(answer, -10)], rng),
  ];
  return {
    tier: 7,
    mode: 'later',
    shown,
    minutesLater,
    answer,
    choices: withChoices(answer, wrong, 4, rng, shown),
    prompt: text('What time will it be in {n} minutes?', { n: minutesLater }),
    key: answer.hour === shown.hour ? 'within' : 'cross',
  };
}
