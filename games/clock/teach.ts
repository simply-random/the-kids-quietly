import { t as text } from '../../shared/i18n';
import { LAST_HINT, type Tip } from '../../shared/teaching';
import { addMinutes, isSameTime, sayTime, swappedHands, timeKey, type ClockRound, type ClockTime } from './engine';

export type Hand = 'hour' | 'minute';

/** What to show on the clock while something is explained. */
export interface Look {
  /** The hand being talked about. The other one fades. */
  hand?: Hand;
  /** Shades how far round the long hand has gone. */
  sweep?: boolean;
  /** The minutes round the outside. */
  minutes?: boolean;
}

export type ClockTip = Tip & Look;

export interface ClockStep extends ClockTip {
  time: ClockTime;
  /** The child does this one: move `hand` until the clock shows `to`. */
  task?: {
    hand: Hand;
    to: ClockTime;
    snap: number;
    /** The long hand may go past 12 and take the hour with it. */
    free?: boolean;
    /** Show the clock to copy, for children who do not know the numbers yet. */
    model?: boolean;
  };
}

const at = (hour: number, minute = 0): ClockTime => ({ hour, minute });
const byFives = (minute: number) => minute - (minute % 5);

/** Words up to half and quarter hours, as the level teaches them. After that 4:35, as on the choices: voices read it right. */
export const nameTime = (time: ClockTime, tier: number): string => (tier > 4 && time.minute ? timeKey(time) : sayTime(time));

/** A short lesson for each level: watch, watch, then do the last step. The hands move from one step to the next. */
export function clockLesson(tier: number): ClockStep[] {
  switch (tier) {
    case 1:
      return [
        { say: text('A clock has a short hand and a long hand.'), time: at(3) },
        { say: text('Look at the short hand. It points to {h}.', { h: 3 }), time: at(3), hand: 'hour' },
        {
          say: text('Move the short hand, so this clock looks the same as the little one.'),
          time: at(3),
          hand: 'hour',
          task: { hand: 'hour', to: at(5), snap: 60, model: true },
        },
      ];
    case 2:
      return [
        { say: text('This is the short hand. It is thick, and it tells the hour.'), time: at(3), hand: 'hour' },
        { say: text('Follow it to the edge. It points to {h}.', { h: 3 }), time: at(3), hand: 'hour' },
        {
          say: text('Your turn! Move the short hand to {h}.', { h: 5 }),
          time: at(3),
          hand: 'hour',
          task: { hand: 'hour', to: at(5), snap: 60 },
        },
      ];
    case 3:
      return [
        { say: text('The long hand points straight up to 12. That means o’clock.'), time: at(4), hand: 'minute' },
        { say: text('The short hand tells which hour. It is {time}.', { time: nameTime(at(4), tier) }), time: at(4), hand: 'hour' },
        { say: text('Watch the long hand go all the way round. The short hand moves on by one: {time}.', { time: nameTime(at(5), tier) }), time: at(5) },
        {
          say: text('Your turn! Make it {time}.', { time: nameTime(at(7), tier) }),
          time: at(5),
          hand: 'hour',
          task: { hand: 'hour', to: at(7), snap: 60 },
        },
      ];
    case 4:
      return [
        { say: text('It is {time}. Watch the long hand.', { time: nameTime(at(4), tier) }), time: at(4), hand: 'minute' },
        { say: text('A quarter of the way round: {time}.', { time: nameTime(at(4, 15), tier) }), time: at(4, 15), sweep: true },
        { say: text('Halfway round: {time}. The short hand is halfway to {next}.', { time: nameTime(at(4, 30), tier), next: 5 }), time: at(4, 30), sweep: true },
        { say: text('One more quarter to go until {next}: {time}.', { time: nameTime(at(4, 45), tier), next: 5 }), time: at(4, 45), sweep: true },
        {
          say: text('Your turn! Move the long hand to make it {time}.', { time: nameTime(at(7, 30), tier) }),
          time: at(7),
          hand: 'minute',
          task: { hand: 'minute', to: at(7, 30), snap: 15 },
        },
      ];
    case 5:
      return [
        { say: text('From one big number to the next, the long hand takes 5 minutes.'), time: at(4, 5), hand: 'minute', minutes: true },
        { say: text('Count by fives from the top: 5, 10, 15, 20. It is {time}.', { time: nameTime(at(4, 20), tier) }), time: at(4, 20), hand: 'minute', minutes: true },
        { say: text('Now the short hand is close to {next}, but it has not got there. The hour is still {h}: {time}.', { next: 5, h: 4, time: nameTime(at(4, 50), tier) }), time: at(4, 50), hand: 'hour', minutes: true },
        {
          say: text('Your turn! Move the long hand to make it {time}.', { time: nameTime(at(8, 35), tier) }),
          time: at(8),
          hand: 'minute',
          minutes: true,
          task: { hand: 'minute', to: at(8, 35), snap: 5 },
        },
      ];
    case 6:
      return [
        { say: text('Each small mark is one minute.'), time: at(4, 1), hand: 'minute', minutes: true },
        { say: text('Count by fives first: 5, 10, 15, 20.'), time: at(4, 20), hand: 'minute', minutes: true },
        { say: text('Then count the small marks: 21, 22, 23. It is {time}.', { time: nameTime(at(4, 23), tier) }), time: at(4, 23), hand: 'minute', minutes: true },
        {
          say: text('Your turn! It is {from}. Move the long hand on to {time}.', { from: nameTime(at(8, 35), tier), time: nameTime(at(8, 37), tier) }),
          time: at(8, 35),
          hand: 'minute',
          minutes: true,
          task: { hand: 'minute', to: at(8, 37), snap: 1 },
        },
      ];
    default:
      return [
        { say: text('It is {time}. What time will it be in {n} minutes?', { time: nameTime(at(2, 50), tier), n: 20 }), time: at(2, 50), minutes: true },
        { say: text('First go to the next hour. That takes {n} minutes.', { n: 10 }), time: at(3), hand: 'minute', minutes: true },
        { say: text('There are {n} minutes left to add. It will be {time}.', { n: 10, time: nameTime(at(3, 10), tier) }), time: at(3, 10), hand: 'minute', minutes: true },
        {
          say: text('Your turn! It is {from}. Move the long hand on by {n} minutes.', { from: nameTime(at(4, 40), tier), n: 30 }),
          time: at(4, 40),
          hand: 'minute',
          minutes: true,
          task: { hand: 'minute', to: at(5, 10), snap: 5, free: true },
        },
      ];
  }
}

/** Says what the chosen answer got wrong, and points to where to look, without giving the answer. */
export function explainMistake(round: ClockRound, choice: ClockTime): ClockTip {
  const { shown, answer, tier } = round;
  if (round.mode === 'match') {
    return { say: text('On that clock the short hand points to {h}. Look where it points here.', { h: choice.hour }), hand: 'hour' };
  }
  if (round.mode === 'hand') {
    return choice.hour === 12
      ? { say: text('The long hand points to 12. Look at the short, thick hand.'), hand: 'hour' }
      : { say: text('Follow the short, thick hand all the way to its number.'), hand: 'hour' };
  }
  if (tier <= 3) {
    return choice.hour === 12
      ? { say: text('The long hand points to 12. The short hand tells the hour.'), hand: 'hour' }
      : { say: text('The short hand tells the hour. Which number does it point to?'), hand: 'hour' };
  }
  if (round.mode === 'later') {
    if (choice.minute === answer.minute) {
      return answer.hour === shown.hour
        ? { say: text('The long hand does not get to 12, so the hour stays the same.'), hand: 'minute', minutes: true }
        : { say: text('The long hand goes past 12, so the hour changes.'), hand: 'minute', minutes: true };
    }
    return { say: text('Close! Start at the long hand, and count on by fives again.'), hand: 'minute', minutes: true };
  }
  if (isSameTime(choice, swappedHands(shown))) {
    return { say: text('That mixes up the hands. The short hand tells the hour, and the long hand tells the minutes.') };
  }
  if (choice.minute === shown.minute) {
    return shown.minute > 30 && choice.hour === addMinutes(shown, 60).hour
      ? { say: text('The short hand is close to {h}, but has it got there yet?', { h: choice.hour }), hand: 'hour' }
      : { say: text('The minutes are right. For the hour, find the number the short hand has just passed.'), hand: 'hour' };
  }
  if (tier === 4) {
    return { say: text('Look at the long hand. How far round has it gone?'), hand: 'minute', sweep: true };
  }
  if (choice.hour === shown.hour && choice.minute === shown.minute / 5) {
    return { say: text('The long hand points to the big {n}, but each big number is 5 minutes. Count by fives.', { n: choice.minute }), hand: 'minute', minutes: true };
  }
  const off = Math.abs(choice.minute - shown.minute);
  if (off === 1 || off === 59) {
    return { say: text('Very close! Count the small marks once more.'), hand: 'minute', minutes: true };
  }
  return { say: text('Look at the long hand, and count by fives from the top.'), hand: 'minute', minutes: true };
}

/** Help in three steps: where to look, how to work it out, and only then the answer. */
export function clockHint(round: ClockRound, step: number): ClockTip {
  const { shown, answer, tier } = round;
  const how: Look = { hand: 'minute', sweep: tier === 4, minutes: tier > 4 };
  if (step >= LAST_HINT) {
    if (round.mode === 'match') return { say: text('This one is the same. Tap it!'), hand: 'hour' };
    if (round.mode === 'hand') return { say: text('It points to {h}. Tap {h}!', { h: answer.hour }), hand: 'hour' };
    const say = text('The answer is {time}. Tap it!', { time: nameTime(answer, tier) });
    return tier <= 3 ? { say } : { say, ...how, hand: undefined };
  }
  if (step <= 1) {
    if (tier <= 3) return { say: text('Look at the short, thick hand.'), hand: 'hour' };
    if (tier < 7) return { say: text('Start with the short hand. Which number has it just passed? That is the hour.'), hand: 'hour' };
    return { say: text('Find the long hand first. How many minutes does it show now?'), hand: 'minute', minutes: true };
  }
  switch (tier) {
    case 1:
      return { say: text('The short hand points to {h} here. Find another clock where it points to {h}.', { h: shown.hour }), hand: 'hour' };
    case 2:
      return { say: text('Put your finger on the short hand, and slide it out to the number.'), hand: 'hour' };
    case 3:
      return { say: text('The long hand is at 12, so it is o’clock. Say the short hand’s number, then o’clock.'), hand: 'hour' };
    case 4:
      return { say: text('Now the long hand. Is it a quarter, half, or three quarters of the way round?'), ...how };
    case 5:
      return { say: text('Now the long hand. Count by fives from the top until you reach it.'), ...how };
    case 6:
      return { say: text('Now the long hand. Count by fives from the top, then add the small marks.'), ...how };
    default: {
      const toHour = 60 - shown.minute;
      return answer.hour === shown.hour
        ? { say: text('It starts at {m} minutes. Count on {n} more by fives.', { m: shown.minute, n: round.minutesLater }), ...how }
        : { say: text('It is {n} minutes to the next hour. Go there first, then add what is left.', { n: toHour }), ...how };
    }
  }
}

/** Why the answer is right, said after every round. */
export function clockReason(round: ClockRound): ClockTip {
  const { shown, answer, tier } = round;
  const time = nameTime(answer, tier);
  const how: Look = { sweep: tier === 4, minutes: tier > 4 };
  switch (tier) {
    case 1:
      return { say: text('Yes! Both short hands point to {h}.', { h: shown.hour }) };
    case 2:
      return { say: text('Yes! The short hand points to {h}.', { h: shown.hour }), hand: 'hour' };
    case 3:
      return { say: text('Yes! Short hand at {h}, long hand at 12: {time}.', { h: shown.hour, time }) };
    case 4:
      if (shown.minute === 15) return { say: text('Yes! The long hand is a quarter of the way round: {time}.', { time }), ...how };
      if (shown.minute === 30) return { say: text('Yes! The long hand is halfway round: {time}.', { time }), ...how };
      return { say: text('Yes! There is one more quarter to go: {time}.', { time }), ...how };
    case 5:
      return { say: text('Yes! The short hand has passed {h}, and the long hand shows {m} minutes: {time}.', { h: shown.hour, m: shown.minute, time }), ...how };
    case 6: {
      const fives = byFives(shown.minute);
      return fives === 0
        ? { say: text('Yes! Count {n} past the top: {time}.', { n: shown.minute, time }), ...how }
        : { say: text('Yes! Count to {m} by fives, then {n} more: {time}.', { m: fives, n: shown.minute - fives, time }), ...how };
    }
    default: {
      if (answer.hour === shown.hour) {
        return { say: text('Yes! {m} and {n} more is {sum} minutes: {time}.', { m: shown.minute, n: round.minutesLater, sum: answer.minute, time }), ...how };
      }
      const toHour = 60 - shown.minute;
      const hour = nameTime(at(answer.hour), tier);
      return answer.minute === 0
        ? { say: text('Yes! {n} minutes takes it to {hour}.', { n: toHour, hour }), ...how }
        : { say: text('Yes! {n} minutes to {hour}, then {rest} more: {time}.', { n: toHour, hour, rest: answer.minute, time }), ...how };
    }
  }
}

/**
 * Where a hand goes when a finger is at `degrees` clockwise from 12. The short hand keeps the minutes.
 * The long hand takes the shortest way, past 12 and into another hour too, unless it is kept in this one.
 */
export function moveHand(time: ClockTime, hand: Hand, degrees: number, snap: number, stayInHour = false): ClockTime {
  const turn = ((degrees % 360) + 360) % 360;
  if (hand === 'hour') return { hour: (Math.round((turn - time.minute / 2) / 30) + 12) % 12 || 12, minute: time.minute };
  const minute = (Math.round(turn / 6 / snap) * snap) % 60;
  if (stayInHour) return { hour: time.hour, minute };
  const shortest = ((minute - time.minute + 89) % 60) - 29;
  return addMinutes(time, shortest);
}

/** The hand under the finger. The short one only inside the numbers, where it reaches; the long one otherwise. */
export function nearestHand(time: ClockTime, degrees: number, distance: number): Hand {
  const apart = (a: number) => Math.abs(((degrees - a + 540) % 360) - 180);
  const hour = (time.hour % 12) * 30 + time.minute / 2;
  return distance < 30 && apart(hour) < apart(time.minute * 6) ? 'hour' : 'minute';
}
