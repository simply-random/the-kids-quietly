import { t as text } from '../../shared/i18n';

export interface ClockTime {
  /** 1 to 12 */
  hour: number;
  /** 0 to 55, in fives */
  minute: number;
}

export interface ClockRound {
  tier: number;
  /** match: same clock face · read: say the time · later: work out a later time */
  mode: 'match' | 'read' | 'later';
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
 * Tier 2 (Emerging 5-7): read o'clock times
 * Tier 3 (Independent 7-9): read half and quarter hours
 * Tier 4 (Sharp 9+): work out the time some minutes later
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

function makeClockRound(tier: number, avoid: ClockTime | undefined, rng: () => number): ClockRound {
  const clamped = Math.max(1, Math.min(4, tier));
  const minutes = clamped <= 2 ? [0] : clamped === 3 ? [15, 30, 45] : Array.from({ length: 12 }, (_, i) => i * 5);

  let shown: ClockTime;
  do {
    shown = { hour: randomInt(12, rng) + 1, minute: minutes[randomInt(minutes.length, rng)] };
  } while (avoid && isSameTime(shown, avoid));

  if (clamped <= 2) {
    const wrong = shuffle(Array.from({ length: 11 }, (_, i) => addMinutes(shown, (i + 1) * 60)), rng);
    return {
      tier: clamped,
      mode: clamped === 1 ? 'match' : 'read',
      shown,
      minutesLater: 0,
      answer: shown,
      choices: withChoices(shown, wrong, 3, rng),
      prompt: clamped === 1 ? text('Find the clock that looks the same!') : text('What time is it?'),
      key: timeKey(shown),
    };
  }

  if (clamped === 3) {
    const wrong = [
      ...shuffle([swappedHands(shown), addMinutes(shown, 60), addMinutes(shown, 30)], rng),
      addMinutes(shown, -60),
    ];
    return {
      tier: 3,
      mode: 'read',
      shown,
      minutesLater: 0,
      answer: shown,
      choices: withChoices(shown, wrong, 4, rng),
      prompt: text('What time is it?'),
      key: `:${shown.minute}`,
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
    tier: 4,
    mode: 'later',
    shown,
    minutesLater,
    answer,
    choices: withChoices(answer, wrong, 4, rng, shown),
    prompt: text('What time will it be in {n} minutes?', { n: minutesLater }),
    key: answer.hour === shown.hour ? 'within' : 'cross',
  };
}
