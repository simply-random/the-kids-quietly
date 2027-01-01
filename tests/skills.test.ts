import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateLettersRound, isNextLetter, pictureOf } from '../games/letters/engine';
import { RHYMES, SOUND_OUT_WORDS, WORD_PARTS } from '../games/letters/reading';
import { generateNumbersRound } from '../games/numbers/engine';
import { fractionValue } from '../games/numbers/quiz';
import { canMeet, generateSortingRound, KINDS, type Card } from '../games/sorting/engine';
import { parseBackup } from '../shared/backup';
import { OFF_SCREEN_IDEAS } from '../shared/endings';
import { getInitialTier, levelRounds, loadStore, MASTERY_KEY, recordRoundCompletion, setManualTier } from '../shared/mastery';
import { skillSummary } from '../shared/progress';
import { GAME_CATALOG, getGameMeta, STAGE_LIST } from '../shared/stages';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  });
});

const many = <T,>(make: () => T, n = 800) => Array.from({ length: n }, make);

describe('Catalog', () => {
  it('names a level and a skill for every tier, and starts older children no lower', () => {
    for (const game of GAME_CATALOG) {
      expect(game.tierLabels).toHaveLength(game.maxTier);
      expect(new Set(game.skills).size).toBe(game.maxTier);
      const starts = STAGE_LIST.map((s) => game.defaultTierByStage[s.id]);
      expect(starts).toEqual([...starts].sort((a, b) => a - b));
      expect(starts.at(-1)).toBeLessThanOrEqual(game.maxTier);
    }
    for (const ideas of Object.values(OFF_SCREEN_IDEAS)) expect(ideas.length).toBeGreaterThan(3);
  });
});

describe('Maths questions', () => {
  const quizzes = (tier: number) => many(() => generateNumbersRound(tier).quiz!);

  it('always offer the answer once among different, sensible choices', () => {
    for (const tier of [3, 5, 7, 8, 9, 10, 11, 12, 13, 14]) {
      for (const q of quizzes(tier)) {
        expect(q.choices).toHaveLength(tier === 3 ? 3 : 4);
        expect(q.choices.filter((c) => c === q.answer)).toHaveLength(1);
        const values = q.choices.map(fractionValue);
        expect(new Set(values.map((v) => v.toFixed(6))).size).toBe(values.length);
        expect(values.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
      }
    }
  });

  it('have the right answers', () => {
    for (const tier of [5, 8, 10, 11, 12]) {
      for (const q of quizzes(tier)) {
        const [a, op, b] = q.question.split(' ');
        const right = op === '+' ? +a + +b : op === '−' ? +a - +b : op === '÷' ? +a / +b : +a * +b;
        expect(Number(q.answer)).toBe(right);
        expect(right).toBeGreaterThan(0);
        if (tier === 5) expect(Math.max(+a, right)).toBeLessThanOrEqual(20);
        if (tier === 8) {
          expect(right).toBeLessThan(100);
          const carries = op === '+' ? (+a % 10) + (+b % 10) > 9 : +a % 10 < +b % 10;
          expect(carries).toBe(q.key === 'carry' || q.key === 'borrow');
        }
        if (tier === 10) {
          expect(right).toBeLessThan(1000);
          const clash = [1, 10, 100].some((p) => {
            const [x, y] = [+a, +b].map((n) => Math.floor(n / p) % 10);
            return op === '+' ? x + y > 9 : x < y;
          });
          expect(clash, q.question).toBe(q.key === 'h-carry' || q.key === 'h-borrow');
          expect(q.picture).toEqual({ kind: 'places', values: [+a, +b], op: op === '+' ? '+' : '-' });
        }
      }
    }
    for (const q of quizzes(13)) {
      const answer = fractionValue(q.answer);
      if (q.key === 'biggest') expect(answer).toBe(Math.max(...q.choices.map(fractionValue)));
      else if (q.key === 'shaded') expect(q.picture).toMatchObject({ value: q.answer });
      else expect(answer).toBeCloseTo(fractionValue(q.question));
    }
    for (const q of quizzes(3)) {
      const pick = q.key === 'most' ? Math.max : Math.min;
      expect(Number(q.answer)).toBe(pick(...q.choices.map(Number)));
    }
  });

  it('tens and ones match what is asked and shown', () => {
    const seen = new Set<string>();
    for (const q of quizzes(7)) {
      seen.add(q.key);
      const [x, y] = `${q.question} ${q.prompt}`.match(/\d+/g)?.map(Number) ?? [];
      const values = q.choices.map(Number);
      const right = {
        blocks: q.picture?.kind === 'blocks' ? q.picture.value : NaN,
        parts: q.question ? x + y : x * 10 + y,
        compare: q.prompt.includes('biggest') ? Math.max(...values) : Math.min(...values),
        'ten-more': y + 10,
        'ten-less': y - 10,
      }[q.key];
      expect(Number(q.answer), q.prompt).toBe(right);
      expect(values.every((v) => v < 110)).toBe(true);
      // The picture gives the answer away unless counting it is the question.
      if (q.picture?.kind === 'blocks') expect(q.picture.asHelp).toBe(q.key !== 'blocks');
    }
    expect(seen.size).toBe(5);
  });

  it('hundreds match what is asked and shown, also with a zero in the middle', () => {
    const seen = new Set<string>();
    let zeros = 0;
    for (const q of quizzes(9)) {
      seen.add(q.key);
      const n = (q.question || q.prompt).match(/\d+/g)?.map(Number) ?? [];
      const values = q.choices.map(Number);
      const right = {
        'h-blocks': q.picture?.kind === 'blocks' ? q.picture.value : NaN,
        'h-parts': q.question ? n.reduce((a, b) => a + b, 0) : n[0] * 100 + n[1] * 10 + n[2],
        'h-compare': q.prompt.includes('biggest') ? Math.max(...values) : Math.min(...values),
        'h-more': n[1] + n[0],
        'h-less': n[1] - n[0],
      }[q.key];
      expect(Number(q.answer), q.prompt).toBe(right);
      expect(right).toBeGreaterThan(99);
      expect(right).toBeLessThan(1000);
      if (q.picture?.kind === 'blocks') expect(q.picture.value).toBeLessThan(400);
      if (q.key === 'h-parts' && q.answer[1] === '0') zeros++;
    }
    expect(seen.size).toBe(5);
    expect(zeros).toBeGreaterThan(0);
  });

  it('story problems come out as told', () => {
    for (const q of quizzes(14)) {
      const [x, y, z] = q.prompt.match(/\d+/g)!.map(Number);
      const right = {
        'times-minus': x * y - z,
        'times-plus': x * y + z,
        'share-plus': y / x + z,
        'minus-plus': x - y + z,
      }[q.key];
      expect(Number(q.answer)).toBe(right);
      expect(right).toBeGreaterThan(0);
    }
  });
});

describe('Reading rounds', () => {
  it('have exactly one right choice', () => {
    for (const tier of [2, 4, 5, 7, 9]) {
      for (const round of many(() => generateLettersRound(tier))) {
        expect(new Set(round.tiles).size).toBe(3);
        expect(round.tiles.filter((t) => isNextLetter(round, 0, t))).toHaveLength(1);
      }
    }
  });

  it('never offer two pictures that rhyme, and have a picture for every word', () => {
    for (const word of [...RHYMES.flatMap((r) => r.pictures), ...SOUND_OUT_WORDS]) expect(pictureOf(word)).toBeTruthy();
    for (const round of many(() => generateLettersRound(4))) {
      const groups = round.tiles.map((t) => RHYMES.findIndex((r) => r.pictures.includes(t)));
      expect(new Set(groups).size).toBe(3);
      expect(RHYMES.find((r) => r.pictures.includes(round.answer))?.words).toContain(round.shown);
    }
  });

  it('never read out what the child is meant to read', () => {
    for (const tier of [5, 7]) {
      for (const round of many(() => generateLettersRound(tier))) expect(round.spokenPrompt).not.toContain(round.shown!);
    }
  });

  it('match sentences to their scene, and list each word part once', () => {
    for (const round of many(() => generateLettersRound(7))) {
      const scene = round.scenes!.find((s) => s.id === round.answer)!;
      if (scene.where) expect(round.shown).toContain(` is ${scene.where} the `);
      else expect(round.shown).toContain(['two', 'three', 'four'][scene.count - 2]);
    }
    expect(new Set(WORD_PARTS.map((w) => w.answer)).size).toBe(WORD_PARTS.length);
    for (const w of WORD_PARTS) expect(new Set([w.answer, ...w.wrong]).size).toBe(3);
  });
});

describe('Sort & Solve engine', () => {
  const kindOf = (id: string) => Object.keys(KINDS).find((k) => KINDS[k].some((o) => o.id === id))!;

  it('always offers the answer once', () => {
    for (let tier = 1; tier <= 6; tier++) {
      for (const round of many(() => generateSortingRound(tier))) {
        const ids = round.choices.map((c) => c.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids).toContain(round.answer);
      }
    }
  });

  it('sorts without anything that fits two groups', () => {
    for (const round of many(() => generateSortingRound(1))) {
      for (const c of round.choices) {
        if (c.id === round.answer) expect(kindOf(c.id)).toBe(round.key);
        else expect(canMeet(round.key, kindOf(c.id))).toBe(true);
      }
      expect(round.group!.map((g) => g.id)).not.toContain(round.answer);
    }
    for (const round of many(() => generateSortingRound(2))) {
      expect(round.choices.filter((c) => kindOf(c.id) !== round.key).map((c) => c.id)).toEqual([round.answer]);
    }
  });

  it('leaves a table gap that only the answer fits', () => {
    for (const tier of [3, 4]) {
      for (const round of many(() => generateSortingRound(tier))) {
        const at = round.grid!.indexOf(null);
        const cols = round.columns!;
        const row = round.grid!.filter((c, i) => c && Math.floor(i / cols) === Math.floor(at / cols)) as Card[];
        const col = round.grid!.filter((c, i) => c && i % cols === at % cols) as Card[];
        const fits = round.choices.filter((c) => c.card!.shape === row[0].shape && c.card!.fill === col[0].fill);
        expect(fits.map((c) => c.id)).toEqual([round.answer]);
      }
    }
  });

  it('gives clues that, read as written, leave exactly one card', () => {
    const fill = { 'filled in': 'solid', stripes: 'striped', 'empty inside': 'open' } as const;
    const fits = (text: string, c: Card) => {
      const not = / not /.test(text);
      const either = text.match(/It is a (\w+) or a (\w+)/);
      if (either) return either.slice(1).includes(c.shape);
      if (/It is (big|small)/.test(text)) return c.big === text.includes('big');
      const f = Object.entries(fill).find(([words]) => text.includes(words));
      const hit = f ? c.fill === f[1] : text.includes(c.shape);
      return not ? !hit : hit;
    };
    for (const round of many(() => generateSortingRound(5))) {
      const left = round.choices.filter((c) => round.clues!.every((clue) => fits(clue, c.card!)));
      expect(left.map((c) => c.id)).toEqual([round.answer]);
      expect(round.clues!.some((c) => c.includes(round.key === 'or' ? ' or ' : ' not '))).toBe(true);
    }
  });

  it('gives an order that follows from the clues', () => {
    for (const round of many(() => generateSortingRound(6))) {
      const older = new Map<string, string>();
      for (const clue of round.clues!) {
        const [, a, how, b] = clue.match(/The (\w+) is (older|younger) than the (\w+)/)!;
        older.set(how === 'older' ? a : b, how === 'older' ? b : a);
      }
      let at = [...older.keys()].find((k) => ![...older.values()].includes(k))!;
      const line = [at];
      while (older.has(at)) line.push((at = older.get(at)!));
      expect(line).toHaveLength(4);
      expect(round.answer).toBe(line[{ oldest: 0, second: 1, youngest: 3 }[round.key]!]);
    }
  });
});

describe('Moving between levels', () => {
  const play = (misses: number, pickOne = true) =>
    recordRoundCompletion('kid', 'independent', 'numbers', misses, { tier: tier(), key: 'x', stumbled: misses > 0, pickOne });
  const tier = () => loadStore().kid?.numbers?.tier ?? 7;

  it('needs first-try answers to move up where there are only a few choices', () => {
    for (let i = 0; i < 6; i++) play(1);
    expect(tier()).toBe(7);
    for (let i = 0; i < 3; i++) play(0);
    expect(tier()).toBe(8);
    expect(skillSummary(getGameMeta('numbers'), loadStore().kid!.numbers!)).toEqual({
      now: 'adding and taking away two-digit numbers',
      done: ['tens and ones in two-digit numbers'],
    });
  });

  it('steps down after two muddled rounds running, not one', () => {
    play(3);
    expect(tier()).toBe(7);
    play(0);
    play(2);
    expect(tier()).toBe(7);
    play(2);
    expect(tier()).toBe(6);
  });

  it('does not let guessing climb the levels', () => {
    setManualTier('kid', 'numbers', 5);
    let highest = 0;
    let sum = 0;
    for (let i = 0; i < 2000; i++) {
      recordRoundCompletion('kid', 'emerging', 'numbers', Math.floor(Math.random() * 4), {
        tier: tier(), key: 'x', stumbled: true, pickOne: true,
      });
      highest = Math.max(highest, tier());
      sum += tier();
    }
    expect(sum / 2000).toBeLessThan(3);
  });
});

describe('Progress saved before levels were added', () => {
  const old = { kid: { numbers: { tier: 3, smoothStreak: 1, roundsCompleted: 9, recent: [{ tier: 2, misses: 0 }, { tier: 3, misses: 1 }], review: [{ tier: 3, key: '4', step: 0, last: 8 }] }, letters: { tier: 4, smoothStreak: 0, roundsCompleted: 2 }, clock: { tier: 3, smoothStreak: 0, roundsCompleted: 1 } } };

  it('keeps each child at the same skill, once', () => {
    data.set('the-kids-quietly-mastery-v1', JSON.stringify(old));
    const label = (id: 'numbers' | 'letters' | 'clock') => getGameMeta(id).tierLabels[loadStore().kid![id]!.tier - 1];
    expect([label('numbers'), label('letters'), label('clock')]).toEqual(['Make 10', 'Spell from Clues', 'Half & Quarter']);
    expect(loadStore().kid!.numbers).toMatchObject({ recent: [{ tier: 2 }, { tier: 4 }], review: [{ tier: 4, key: '4' }] });
    recordRoundCompletion('kid', 'early', 'clock', 0);
    expect(data.has('the-kids-quietly-mastery-v1')).toBe(false);
    expect(JSON.parse(data.get(MASTERY_KEY)!).kid.numbers.tier).toBe(4);
    expect(label('numbers')).toBe('Make 10');
  });

  it('moves the levels above Tens & Ones up by one, once', () => {
    const at = (tier: number) => ({ tier, smoothStreak: 0, roundsCompleted: 4, passed: [6, 7], recent: [{ tier, misses: 0 }] });
    data.set('the-kids-quietly-mastery-v2', JSON.stringify({ a: { numbers: at(6) }, b: { numbers: at(7) }, c: { numbers: at(10), letters: at(7) } }));
    const store = loadStore();
    expect([store.a, store.b, store.c].map((g) => g!.numbers!.tier)).toEqual([6, 8, 14]);
    expect(store.b!.numbers).toMatchObject({ passed: [6, 8], recent: [{ tier: 8 }] });
    expect(store.c!.letters!.tier).toBe(7);
    setManualTier('a', 'numbers', 7);
    expect(data.has('the-kids-quietly-mastery-v2')).toBe(false);
    expect(loadStore().a!.numbers!.tier).toBe(7);
    expect(loadStore().b!.numbers!.tier).toBe(8);
  });

  it('keeps the skill when the in-between levels were added, and brings ages 3–5 back to their top level', () => {
    const at = (tier: number) => ({ tier, smoothStreak: 1, roundsCompleted: 4, passed: [1, 2] });
    data.set('the-kids-quietly-mastery-v3', JSON.stringify({ kid: { memory: at(3), patterns: at(4), clock: at(2), shapes: at(2) } }));
    const label = (id: 'memory' | 'patterns' | 'clock' | 'shapes', stage: 'early' | 'independent') =>
      getGameMeta(id).tierLabels[getInitialTier('kid', stage, id) - 1];
    expect((['memory', 'patterns', 'clock', 'shapes'] as const).map((id) => label(id, 'independent'))).toEqual([
      '3×4 Classic', 'Number Patterns', "O'Clock", '4 Shadows',
    ]);
    expect((['memory', 'patterns', 'clock', 'shapes'] as const).map((id) => label(id, 'early'))).toEqual([
      '2×4 Steady', 'Missing Car', "O'Clock", '4 Shadows',
    ]);
    expect(loadStore().kid!.clock!.passed).toEqual([1, 3]);
  });

  it('keeps the skill when five-minute times and division were added', () => {
    const at = (tier: number) => ({ tier, smoothStreak: 1, roundsCompleted: 4, chosen: tier });
    data.set('the-kids-quietly-mastery-v4', JSON.stringify({ a: { clock: at(5), numbers: at(10) }, b: { clock: at(4), numbers: at(9) } }));
    const label = (kid: string, id: 'clock' | 'numbers') => getGameMeta(id).tierLabels[getInitialTier(kid, 'sharp', id) - 1];
    expect([label('a', 'clock'), label('a', 'numbers')]).toEqual(['Minutes Later', 'Fractions']);
    expect([label('b', 'clock'), label('b', 'numbers')]).toEqual(['Half & Quarter', 'Times Tables']);
    expect(loadStore().a!.clock!.chosen).toBe(7);
  });

  it('keeps the skill when hundreds and single minutes were added', () => {
    const at = (tier: number) => ({ tier, smoothStreak: 1, roundsCompleted: 4, chosen: tier, passed: [tier - 1], review: [{ tier, key: '24d6', step: 0, last: 3 }] });
    data.set('the-kids-quietly-mastery-v6', JSON.stringify({ a: { clock: at(6), numbers: at(10), measure: at(6) }, b: { clock: at(5), numbers: at(8) } }));
    const label = (kid: string, id: 'clock' | 'numbers' | 'measure') => getGameMeta(id).tierLabels[getInitialTier(kid, 'sharp', id) - 1];
    expect([label('a', 'clock'), label('a', 'numbers'), label('a', 'measure')]).toEqual(['Minutes Later', 'Division', 'Making Change']);
    expect([label('b', 'clock'), label('b', 'numbers')]).toEqual(['Five Minutes', 'Two-Digit Sums']);
    expect(loadStore().a!.numbers).toMatchObject({ chosen: 12, passed: [11], review: [{ tier: 12 }] });
  });

  it('converts old backups but not new ones', () => {
    const file = (version: number) =>
      parseBackup(JSON.stringify({ app: 'the-kids-quietly', version, profiles: { profiles: [{ id: 'kid', stage: 'early' }] }, mastery: old }));
    expect(file(1)?.mastery.kid?.numbers?.tier).toBe(4);
    expect(file(2)?.mastery.kid?.numbers?.tier).toBe(3);
    expect(file(3)?.mastery.kid?.numbers?.tier).toBe(3);
    expect(file(4)?.mastery.kid?.numbers?.tier).toBe(3);
    expect(file(3)?.mastery.kid?.clock?.tier).toBe(4);
    expect(file(4)?.mastery.kid?.clock?.tier).toBe(3);
    expect(file(5)?.mastery.kid?.clock?.tier).toBe(3);
    expect(file(6)?.mastery.kid?.clock?.tier).toBe(3);
    expect(file(7)?.mastery.kid?.numbers?.tier).toBe(3);
    expect(file(8)).toBeNull();
  });

  it('puts ages 3–5 on matching characters, and keeps older children reading them', () => {
    const at = (tier: number) => ({ tier, smoothStreak: 1, roundsCompleted: 4 });
    data.set('the-kids-quietly-mastery-v5', JSON.stringify({ a: { chinese: at(2) }, b: { chinese: at(4) }, c: { chinese: at(1) } }));
    expect(getInitialTier('a', 'early', 'chinese')).toBe(2);
    expect(getInitialTier('a', 'emerging', 'chinese')).toBe(3);
    expect(getInitialTier('b', 'sharp', 'chinese')).toBe(5);
    expect(getInitialTier('c', 'early', 'chinese')).toBe(1);
  });

  it('counts the rounds played at a level, starting again at a new one', () => {
    const play = (misses = 0) => recordRoundCompletion('kid', 'early', 'chinese', misses, { tier: getInitialTier('kid', 'early', 'chinese'), key: '山', stumbled: false, pickOne: true });
    play();
    expect(levelRounds('kid', 'chinese')).toBe(1);
    play();
    expect(getInitialTier('kid', 'early', 'chinese')).toBe(2);
    expect(levelRounds('kid', 'chinese')).toBe(0);
    for (let n = 0; n < 5; n++) play();
    expect(levelRounds('kid', 'chinese')).toBe(5);
    setManualTier('kid', 'chinese', 2);
    expect(levelRounds('kid', 'chinese')).toBe(5);
    setManualTier('kid', 'chinese', 1);
    expect(levelRounds('kid', 'chinese')).toBe(0);
  });
});
