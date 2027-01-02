import { t } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { cheapestPair, dollars, GOODS, NEEDS, packId, pairCost, savedByWeek, type GoodId, type Pack, type Priced, type Scene, type ShopRound } from './engine';

const nameOf = (id: string): string => t(GOODS[id as GoodId]);
const cents = (n: number): string => `${n}¢`;
const each = (p: Pack): number => p.cents / p.count;
const moneyIn = (text: string): number => Number(text.replace('$', ''));

/** Two things picked in Pick Two are one choice. */
export const pairId = (ids: readonly string[]): string => ids.join(',');
const fits = (have: number, goods: readonly Priced[], pair: string): boolean => pairCost(goods, pair.split(',')) <= have;

const ask = (tier: number, key: string, scene: Scene, prompt: string, answer: string, choices: string[]): ShopRound => ({ tier, key, scene, prompt, answer, choices });

function lesson(tier: number): LessonStep<ShopRound>[] {
  const yourTurn = (round: ShopRound, say: string): LessonStep<ShopRound> => ({ say, round, task: true });
  switch (tier) {
    case 1: {
      const r = ask(1, 'enough', { kind: 'buy', have: 4, goods: [{ id: 'kite', price: 6 }, { id: 'ball', price: 3 }, { id: 'drum', price: 5 }] }, '', 'ball', ['kite', 'ball', 'drum']);
      return [
        { say: t('You have {n} coins. Each thing shows how many coins it costs.', { n: 4 }), round: r },
        { say: t('The {thing} costs {price}. That is more than {n}, so you cannot buy it yet.', { thing: nameOf('kite'), price: 6, n: 4 }), round: r },
        { say: t('The {thing} costs {price}. You have enough!', { thing: nameOf('ball'), price: 3 }), round: r, solved: true },
        yourTurn(
          ask(1, 'enough', { kind: 'buy', have: 3, goods: [{ id: 'hat', price: 5 }, { id: 'cup', price: 4 }, { id: 'book', price: 2 }] }, '', 'book', ['hat', 'cup', 'book']),
          t('Your turn! You have {n} coins. Which one can you buy?', { n: 3 }),
        ),
      ];
    }
    case 2: {
      const r = ask(2, 'need', { kind: 'sort' }, '', 'water', ['balloon', 'water', 'drum']);
      return [
        { say: t('Some things we need to stay healthy and safe.'), round: r },
        { say: t('Everybody needs water to drink, so water is a need.'), round: r, solved: true },
        { say: t('A kite is fun, but we can do without it. That is a want.'), round: ask(2, 'want', { kind: 'sort' }, '', 'kite', ['bread', 'kite', 'coat']), solved: true },
        yourTurn(ask(2, 'need', { kind: 'sort' }, '', 'coat', ['coat', 'boat', 'candy']), t('Your turn! Which one do we need when it is cold?')),
      ];
    }
    case 3: {
      const goods: Priced[] = [{ id: 'ball', price: 4 }, { id: 'drum', price: 8 }, { id: 'cup', price: 3 }, { id: 'kite', price: 9 }];
      const r = ask(3, 'to-10', { kind: 'pickTwo', have: 10, goods }, '', '', goods.map((g) => g.id));
      const mine: Priced[] = [{ id: 'book', price: 5 }, { id: 'hat', price: 2 }, { id: 'boat', price: 7 }, { id: 'cake', price: 3 }];
      return [
        { say: t('You have {n} coins, and you can pick two things.', { n: 10 }), round: r },
        { say: t('{a} and {b} is {sum}. That is too much.', { a: 4, b: 8, sum: 12 }), round: r },
        { say: t('{a} and {b} is {sum}. That works, and {left} coins are left.', { a: 4, b: 3, sum: 7, left: 3 }), round: r, solved: true },
        yourTurn(ask(3, 'to-10', { kind: 'pickTwo', have: 9, goods: mine }, '', '', mine.map((g) => g.id)), t('Your turn! You have {n} coins. Pick any two you can pay for.', { n: 9 })),
      ];
    }
    case 4: {
      const save = (good: GoodId, cost: number, weekly: number, choices: string[]) =>
        ask(4, 'nothing', { kind: 'save', good, cost, weekly, have: 0 }, t('The {thing} costs {cost} coins. You save {weekly} every week. How many weeks will it take?', { thing: nameOf(good), cost, weekly }), String(cost / weekly), choices);
      const r = save('kite', 12, 3, ['3', '4', '5', '9']);
      return [
        { say: t('You cannot buy it today, but you can save a little every week.'), round: r },
        { say: t('Count up by {n}s until you have enough: {list}.', { n: 3, list: '3, 6, 9, 12' }), round: r, show: true },
        { say: t('That took {n} weeks.', { n: 4 }), round: r, solved: true },
        yourTurn(save('ball', 10, 2, ['4', '6', '5', '8']), t('Your turn! Count up by {n}s until you have {cost}.', { n: 2, cost: 10 })),
      ];
    }
    case 5: {
      const packs = (all: Pack[], best: number) => ask(5, 'packs', { kind: 'packs', packs: all }, t('The pencils are all the same. Where does each one cost the least?'), packId(all[best]), all.map(packId));
      const r = packs([{ count: 2, cents: 16 }, { count: 4, cents: 20 }, { count: 3, cents: 21 }], 1);
      return [
        { say: t('The lowest price is not always the best buy. How many do you get for it?'), round: r },
        { say: t('Share the price between the pencils. {cents} for {n} is {each} each.', { cents: '20¢', n: 4, each: '5¢' }), round: r, show: true },
        { say: t('Here each one costs the least, so this is the better buy.'), round: r, solved: true },
        yourTurn(packs([{ count: 2, cents: 14 }, { count: 3, cents: 24 }, { count: 5, cents: 30 }], 2), t('Your turn! Work out what one pencil costs in each pack.')),
      ];
    }
    default: {
      const plan = (have: number, save: number, share: number, choices: string[]) =>
        ask(6, 'jars', { kind: 'plan', rows: [{ label: 'Money you have', value: dollars(have) }, { label: 'To save', value: dollars(save) }, { label: 'To share', value: dollars(share) }] },
          t('You have {total} dollars. You save {save} and share {share}. How much is left to spend?', { total: have, save, share }), dollars(have - save - share), choices);
      const r = plan(20, 8, 3, ['$12', '$9', '$11', '$17']);
      return [
        { say: t('A plan gives every dollar a job: some to save, some to share, some to spend.'), round: r },
        { say: t('Take away what you save: {a} − {b} is {c}.', { a: 20, b: 8, c: 12 }), round: r },
        { say: t('Then take away what you share: {a} − {b} is {c}. That is left to spend.', { a: 12, b: 3, c: 9 }), round: r, solved: true },
        yourTurn(plan(15, 6, 2, ['$9', '$13', '$7', '$8']), t('Your turn! Take away what you save, and then what you share.')),
      ];
    }
  }
}

/** What goes out of a plan, a row at a time. */
function planSteps(round: ShopRound): { have: number; out: number[] } {
  const rows = round.scene.kind === 'plan' ? round.scene.rows : [];
  return { have: moneyIn(rows[0].value), out: rows.slice(1).map((r) => r.worth ?? moneyIn(r.value)) };
}

function mistake(round: ShopRound, choice: string): Tip {
  const { scene, answer } = round;
  switch (scene.kind) {
    case 'buy': {
      const { price } = scene.goods.find((g) => g.id === choice)!;
      return {
        say: round.key === 'enough'
          ? t('That costs {price}, but you only have {n}. Is there one that costs less?', { price, n: scene.have })
          : t('That costs {price}, and you have {n}, so you can buy it. Which one costs more than {n}?', { price, n: scene.have }),
      };
    }
    case 'sort':
      return { say: NEEDS.includes(choice as GoodId) ? t('We do need that one. Which one is just for fun?') : t('That one is fun to have, but we can do without it. Which one can we not do without?') };
    case 'pickTwo':
      return { say: t('That makes {sum} coins, but you have {have}. Try another two.', { sum: pairCost(scene.goods, choice.split(',')), have: scene.have }) };
    case 'save': {
      const n = Number(choice);
      if (scene.have && n === Math.ceil(scene.cost / scene.weekly)) return { say: t('Remember, you have {n} already. Start counting from there.', { n: scene.have }), show: false };
      const sum = scene.have + scene.weekly * n;
      return { say: n < Number(answer) ? t('Week {n}: you have {sum}. That is not enough yet.', { n, sum }) : t('You would have enough sooner than that. Count week by week.'), show: false };
    }
    case 'packs': {
      const pack = scene.packs.find((p) => packId(p) === choice)!;
      return { say: t('Here each one costs {each}. Is there a pack where one costs less?', { each: cents(each(pack)) }), show: false };
    }
    case 'plan': {
      const { have, out } = planSteps(round);
      const n = moneyIn(choice);
      if (n === have - out[0] || n === have - out[1]) return { say: t('That takes away only one thing. What else does the money go to?') };
      return { say: round.key === 'party' ? t('Not quite. Take away the cake, and the drinks for everyone.') : t('Not quite. Take away what you save, and what you share.') };
    }
  }
}

function hint(round: ShopRound, step: number): Tip {
  const { scene, answer } = round;
  const last = step >= LAST_HINT;
  switch (scene.kind) {
    case 'buy': {
      const enough = round.key === 'enough';
      if (step === 1) return { say: t('Count your coins, and then the coins under each thing.') };
      if (!last) return { say: enough ? t('You have {n}. Look for a price of {n} or less.', { n: scene.have }) : t('You have {n}. Look for a price that is more than {n}.', { n: scene.have }) };
      const { price } = scene.goods.find((g) => g.id === answer)!;
      return { say: enough ? t('The {thing} costs {price}, and you have {n}. Tap it!', { thing: nameOf(answer), price, n: scene.have }) : t('The {thing} costs {price}, and you only have {n}. Tap it!', { thing: nameOf(answer), price, n: scene.have }) };
    }
    case 'sort': {
      const need = round.key === 'need';
      if (step === 1) return { say: t('For each one, ask: what would happen if nobody had it?') };
      if (!last) return { say: need ? t('We need food, water, a home, and clothes. And we need to keep clean.') : t('A want is something to play with, or a treat.') };
      return { say: need ? t('We need this one: {thing}. Tap it!', { thing: nameOf(answer) }) : t('This one is a want: {thing}. Tap it!', { thing: nameOf(answer) }) };
    }
    case 'pickTwo': {
      if (step === 1) return { say: t('Two prices together may be {n} at most. Start with one that does not cost much.', { n: scene.have }) };
      const prices = cheapestPair(scene.goods).map((id) => scene.goods.find((g) => g.id === id)!.price);
      if (!last) return { say: t('If you pick one for {a}, you have {b} left for the other.', { a: prices[0], b: scene.have - prices[0] }) };
      return { say: t('These two make {sum}, and you have {have}. Tap them both!', { sum: prices[0] + prices[1], have: scene.have }) };
    }
    case 'save':
      if (step === 1) return { say: scene.have ? t('Start at {n}, which you have already. Add {w} for each week.', { n: scene.have, w: scene.weekly }) : t('Start at 0, and add {w} for each week.', { w: scene.weekly }), show: false };
      if (!last) return { say: t('Look at the list. In which week do you have enough?') };
      return { say: t('After {n} weeks you have {cost}. Tap {n}!', { n: answer, cost: scene.cost }) };
    case 'packs': {
      if (step === 1) return { say: t('Share each price between the pencils in the pack.'), show: false };
      if (!last) return { say: t('Now it shows what each one costs. Which is the lowest?') };
      const best = scene.packs.find((p) => packId(p) === answer)!;
      return { say: t('{each} each is the lowest. Tap it!', { each: cents(each(best)) }) };
    }
    case 'plan': {
      const { have, out } = planSteps(round);
      if (step === 1) {
        if (round.key === 'party') return { say: t('First work out what the drinks cost for everyone.'), show: false };
        return { say: round.key === 'half' ? t('First work out half. Share the money into two equal parts.') : t('Start with all the money, and take away one thing at a time.'), show: false };
      }
      if (!last) return { say: t('{a} − {b} is {c}. What else do you take away?', { a: have, b: out[0], c: have - out[0] }) };
      return { say: t('{a} − {b} is {n}. Tap it!', { a: have - out[0], b: out[1], n: answer }) };
    }
  }
}

function reason(round: ShopRound, used: readonly string[]): Tip {
  const { scene, answer } = round;
  switch (scene.kind) {
    case 'buy': {
      const { price } = scene.goods.find((g) => g.id === answer)!;
      const vars = { thing: nameOf(answer), price, n: scene.have };
      if (round.key === 'enough') {
        return { say: price === scene.have ? t('Yes! The {thing} costs {price}, and you have just enough.', vars) : t('Yes! The {thing} costs {price}, and you have {n}. Some coins are left.', vars) };
      }
      return { say: t('Yes! The {thing} costs {price}. You need {more} more.', { ...vars, more: price - scene.have }) };
    }
    case 'sort':
      return { say: round.key === 'need' ? t('Yes! We need this to stay healthy and safe: {thing}.', { thing: nameOf(answer) }) : t('Yes! This is a want: {thing}. Nice to have, and fine to wait for.', { thing: nameOf(answer) }) };
    case 'pickTwo': {
      const sum = pairCost(scene.goods, (used[0] ?? pairId(cheapestPair(scene.goods))).split(','));
      return { say: t('That makes {sum} coins. You have {left} left.', { sum, left: scene.have - sum }) };
    }
    case 'save':
      return { say: t('Yes! {n} weeks: {list}.', { n: answer, list: savedByWeek(scene).join(', ') }) };
    case 'packs':
      return { say: t('Yes! Here each one costs only {each}.', { each: cents(each(scene.packs.find((p) => packId(p) === answer)!)) }) };
    case 'plan': {
      const { have, out } = planSteps(round);
      return { say: t('Yes! {a} − {b} − {c} is {n}.', { a: have, b: out[0], c: out[1], n: answer }) };
    }
  }
}

export const shopTeacher: Teacher<ShopRound> = {
  lesson,
  isRight: (round, choice) => (round.scene.kind === 'pickTwo' ? fits(round.scene.have, round.scene.goods, choice) : choice === round.answer),
  mistake,
  hint,
  reason,
};
