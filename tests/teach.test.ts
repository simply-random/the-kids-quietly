import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addMinutes, generateClockRound, isSameTime, timeKey, type ClockRound } from '../games/clock/engine';
import { clockHint, clockLesson, clockReason, explainMistake, moveHand, nameTime, nearestHand } from '../games/clock/teach';
import { createBackup, parseBackup } from '../shared/backup';
import { HELP_TIPS } from '../shared/helpTips';
import { setLang } from '../shared/i18n';
import { getMasteryRecord, markTaught, needsLesson, recordRoundCompletion, resetTiersForStage } from '../shared/mastery';
import { LAST_HINT } from '../shared/teaching';
import { getGameMeta, type GameId } from '../shared/stages';

const TIERS = [1, 2, 3, 4, 5, 6, 7];
const rounds = (tier: number, count = 300): ClockRound[] => Array.from({ length: count }, () => generateClockRound(tier));
const at = (hour: number, minute = 0) => ({ hour, minute });
/** As words, so that "4 20" is not found inside "14 20". */
const plain = (text: string) => ` ${text.replace(/[.,:!?]/g, ' ')} `.replace(/ +/g, ' ');
const names = (text: string, time: string) => plain(text).includes(plain(time));

describe('Tick Tock lessons', () => {
  it('show each level in a few steps, and end with one the child can do', () => {
    for (const tier of TIERS) {
      const steps = clockLesson(tier);
      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.length).toBeLessThanOrEqual(5);
      expect(steps.filter((s) => s.task)).toEqual([steps.at(-1)]);
      const { time, task } = steps.at(-1)!;
      expect(isSameTime(time, task!.to)).toBe(false);
      // One tap where the hand should go is enough.
      const goal = task!.hand === 'hour' ? (task!.to.hour % 12) * 30 : task!.to.minute * 6;
      expect(moveHand(time, task!.hand, goal, task!.snap, !task!.free)).toEqual(task!.to);
    }
  });
});

describe('Tick Tock help', () => {
  it('explains every wrong answer without giving the right one', () => {
    for (const tier of TIERS) {
      for (const round of rounds(tier)) {
        for (const choice of round.choices.filter((c) => !isSameTime(c, round.answer))) {
          const { say } = explainMistake(round, choice);
          expect(names(say, nameTime(round.answer, tier)), say).toBe(false);
          expect(say).not.toContain(timeKey(round.answer));
        }
      }
    }
  });

  it('names the usual slips', () => {
    const read = (tier: number, shown: { hour: number; minute: number }) =>
      ({ tier, mode: 'read', shown, answer: shown, minutesLater: 0, choices: [], prompt: '', key: '' }) as ClockRound;
    expect(explainMistake(read(4, at(3, 30)), at(6, 15)).say).toMatch(/mixes up/);
    expect(explainMistake(read(5, at(4, 50)), at(5, 50)).say).toMatch(/close to 5/);
    expect(explainMistake(read(5, at(4, 10)), at(3, 10)).say).toMatch(/minutes are right/);
    expect(explainMistake(read(5, at(4, 35)), at(4, 7)).say).toMatch(/big 7/);
    expect(explainMistake(read(6, at(4, 59)), at(5, 0)).say).toMatch(/Very close/);
    expect(explainMistake(read(3, at(4)), at(12)).say).toMatch(/long hand points to 12/);
    const later = { ...read(7, at(2, 50)), mode: 'later', minutesLater: 20, answer: at(3, 10) } as ClockRound;
    expect(explainMistake(later, at(2, 10)).say).toMatch(/past 12/);
  });

  it('keeps the answer for the last hint, and always says why it was right', () => {
    for (const tier of TIERS) {
      for (const round of rounds(tier)) {
        const answer = tier <= 2 ? String(round.answer.hour) : nameTime(round.answer, tier);
        if (tier > 1) {
          expect(names(clockHint(round, 1).say, answer)).toBe(false);
          expect(names(clockHint(round, 2).say, answer)).toBe(false);
          expect(names(clockHint(round, LAST_HINT).say, answer)).toBe(true);
        }
        expect(names(clockReason(round).say, answer), clockReason(round).say).toBe(true);
      }
    }
  });

  it('speaks only Chinese in Chinese', () => {
    setLang('zh');
    for (const tier of TIERS) {
      const said = [
        ...clockLesson(tier).map((s) => s.say),
        ...rounds(tier, 60).flatMap((r) => [
          ...r.choices.filter((c) => !isSameTime(c, r.answer)).map((c) => explainMistake(r, c).say),
          ...[1, 2, 3].map((n) => clockHint(r, n).say),
          clockReason(r).say,
        ]),
      ];
      for (const s of said) expect(s).not.toMatch(/[a-z{}]/i);
    }
    setLang('en');
  });

  it('has a tip for grown-ups at every level of each game that teaches', () => {
    for (const [id, tips] of Object.entries(HELP_TIPS)) expect(tips).toHaveLength(getGameMeta(id as GameId).maxTier);
  });
});

describe('A clock to turn', () => {
  it('takes the long hand the short way round, and the hour along with it', () => {
    expect(moveHand(at(4, 50), 'minute', 60, 5)).toEqual(at(5, 10));
    expect(moveHand(at(1, 5), 'minute', 330, 5)).toEqual(at(12, 55));
    expect(moveHand(at(4, 50), 'minute', 60, 5, true)).toEqual(at(4, 10));
    expect(moveHand(at(4, 0), 'minute', 180, 5)).toEqual(at(4, 30));
    expect(moveHand(at(4, 58), 'minute', 359, 5)).toEqual(at(5, 0));
    let time = at(3);
    for (let i = 1; i <= 120; i++) time = moveHand(time, 'minute', i * 6, 1);
    expect(time).toEqual(at(5));
  });

  it('moves the short hand by whole hours and keeps the minutes', () => {
    expect(moveHand(at(3, 30), 'hour', 200, 60)).toEqual(at(6, 30));
    expect(moveHand(at(3), 'hour', -2, 60)).toEqual(at(12));
    for (let h = 1; h <= 12; h++) for (const m of [0, 20, 55]) {
      const { hour } = { hour: (h % 12) * 30 + m / 2 };
      expect(moveHand(at(8, m), 'hour', hour, 60)).toEqual(at(h, m));
    }
  });

  it('picks the hand under the finger', () => {
    expect(nearestHand(at(3), 85, 20)).toBe('hour');
    expect(nearestHand(at(3), 85, 42)).toBe('minute');
    expect(nearestHand(at(3), 5, 20)).toBe('minute');
    expect(addMinutes(at(3), 0)).toEqual(at(3));
  });
});

describe('Lessons seen', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    vi.stubGlobal('window', new EventTarget());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('come once for each child and level, and are kept through rounds, stages and backups', () => {
    expect(needsLesson('child-1', 'clock', 2)).toBe(true);
    markTaught('child-1', 'early', 'clock', 2);
    expect(getMasteryRecord('child-1', 'early', 'clock')).toMatchObject({ tier: 2, roundsCompleted: 0 });
    recordRoundCompletion('child-1', 'early', 'clock', 0);
    resetTiersForStage('child-1', 'emerging');
    expect(needsLesson('child-1', 'clock', 2)).toBe(false);
    expect(needsLesson('child-1', 'clock', 3)).toBe(true);
    expect(needsLesson('b', 'clock', 2)).toBe(true);
    expect(parseBackup(JSON.stringify(createBackup()))!.mastery['child-1']!.clock!.taught).toEqual([2]);
  });
});
