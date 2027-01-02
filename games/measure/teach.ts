import { t } from '../../shared/i18n';
import { LAST_HINT, type LessonStep, type Teacher, type Tip } from '../../shared/teaching';
import { COINS, countUp, dollars, money, total, type CoinId, type MeasureRound, type Scene } from './engine';

const toCents = (text: string): number => (text.startsWith('$') ? Math.round(Number(text.slice(1)) * 100) : parseInt(text, 10));
const billsOf = (bills: readonly number[]): string => `$${bills.reduce((a, b) => a + b, 0)}`;
/** 25¢, 35¢, 45¢, 50¢: the total after each coin. */
const runningTotal = (coins: readonly CoinId[]): string => coins.map((_, i) => money(total(coins.slice(0, i + 1)))).join(', ');

const ask = (tier: number, key: string, scene: Scene, prompt: string, answer: string, others: string[]): MeasureRound => ({
  tier, key, scene, prompt, answer, choices: [others[0], answer, ...others.slice(1)],
});

function lesson(tier: number): LessonStep<MeasureRound>[] {
  const yourTurn = (round: MeasureRound, say: string): LessonStep<MeasureRound> => ({ say, round, task: true });
  switch (tier) {
    case 1: {
      const r = ask(1, 'longest', { kind: 'lengths', thing: 'pencil' }, t('Which one is the longest?'), '9', ['4', '6']);
      return [
        { say: t('These three all start at the same place, on the left.'), round: r },
        { say: t('Look where each one stops. This one goes the furthest, so it is the longest.'), round: r, solved: true },
        yourTurn(ask(1, 'shortest', { kind: 'lengths', thing: 'ribbon' }, t('Which one is the shortest?'), '3', ['8', '5']), t('Your turn! Which one is the shortest? It stops first.')),
      ];
    }
    case 2: {
      const r = ask(2, '4', { kind: 'blocks', thing: 'pencil', length: 4 }, t('How many blocks long is it?'), '4', ['3', '5', '6']);
      return [
        { say: t('The blocks start where the pencil starts, and stop where it stops. There are no gaps.'), round: r },
        { say: t('Count the blocks: 1, 2, 3, 4.'), round: r, show: true },
        { say: t('The pencil is {n} blocks long.', { n: 4 }), round: r, solved: true },
        yourTurn(ask(2, '6', { kind: 'blocks', thing: 'brush', length: 6 }, t('How many blocks long is it?'), '6', ['5', '7', '8']), t('Your turn! Count the blocks under the brush.')),
      ];
    }
    case 3: {
      const pick = (coin: CoinId, prompt: string) => ask(3, coin, { kind: 'pickCoin' }, prompt, coin, (['dime', 'quarter', 'penny', 'nickel'] as CoinId[]).filter((c) => c !== coin));
      return [
        { say: t('The brown one is a penny. It is worth 1 cent.'), round: pick('penny', ''), solved: true },
        { say: t('The biggest one is a quarter. It is worth 25 cents.'), round: pick('quarter', ''), solved: true },
        { say: t('The dime is the smallest, but it is worth 10 cents.'), round: pick('dime', ''), solved: true },
        { say: t('The nickel is bigger than the dime, but it is only worth 5 cents.'), round: pick('nickel', ''), solved: true },
        yourTurn(pick('dime', t('Which coin is the dime?')), t('Your turn! Which coin is the dime? Remember, it is small.')),
      ];
    }
    case 4: {
      const ruler = (thing: 'pencil' | 'ribbon', start: number, length: number, others: string[]) =>
        ask(4, start ? 'offset' : 'start', { kind: 'ruler', thing, start, length }, '', `${length} cm`, others);
      const r = ruler('pencil', 0, 5, ['6 cm', '4 cm', '7 cm']);
      const off = ruler('pencil', 2, 5, ['7 cm', '6 cm', '4 cm']);
      return [
        { say: t('This pencil starts at 0 and stops at 5. It is 5 cm long.'), round: r, solved: true },
        { say: t('Careful! This one starts at 2, not at 0.'), round: off },
        { say: t('Count the spaces from one end to the other: 5. It is still 5 cm long.'), round: off, solved: true },
        yourTurn(ruler('ribbon', 3, 4, ['7 cm', '5 cm', '3 cm']), t('Your turn! How long is the ribbon? It does not start at 0.')),
      ];
    }
    case 5: {
      const coins: CoinId[] = ['quarter', 'dime', 'dime', 'nickel'];
      const r = ask(5, 'quarters', { kind: 'coins', coins }, t('How much money is this?'), '50¢', ['45¢', '55¢', '4¢']);
      return [
        { say: t('Say what each coin is worth. Start with the biggest.'), round: r, show: true },
        { say: t('Now add as you go: {list}.', { list: runningTotal(coins) }), round: r, show: true },
        { say: t('The last number is how much there is: {n}.', { n: '50¢' }), round: r, solved: true },
        yourTurn(ask(5, 'mixed', { kind: 'coins', coins: ['dime', 'dime', 'nickel', 'penny'] }, t('How much money is this?'), '26¢', ['31¢', '21¢', '4¢']), t('Your turn! Start at 10, and add one coin at a time.')),
      ];
    }
    case 6: {
      const price = (cents: number, others: string[]) =>
        ask(6, 'change', { kind: 'price', cents }, t('This costs {n} cents. You pay with one dollar. How much change do you get?', { n: cents }), money(100 - cents), others);
      const r = price(65, ['45¢', '25¢', '65¢']);
      return [
        { say: t('One dollar is 100 cents. You pay more than it costs, so you get some back.'), round: r },
        { say: t('Count up from {a}: 5 more makes {b}.', { a: '65¢', b: '70¢' }), round: r },
        { say: t('And 30 more makes 100. 5 and 30 is 35, so you get {n} back.', { n: '35¢' }), round: r, solved: true },
        yourTurn(price(80, ['30¢', '10¢', '80¢']), t('Your turn! How much more takes {a} up to 100?', { a: '80¢' })),
      ];
    }
    case 7: {
      const r = ask(7, 'bills', { kind: 'cash', bills: [5, 1], coins: ['quarter', 'quarter'] }, t('How much money is this?'), '$6.50', ['$6.25', '$7.50', '$5.50']);
      const written = (d: number, c: number, others: string[]) =>
        ask(7, 'written', { kind: 'written', dollars: d, cents: c }, t('Which price is {d} dollars and {c} cents?', { d, c }), dollars(d * 100 + c), others);
      return [
        { say: t('Count the bills first: 5 and 1 is 6 dollars.'), round: r },
        { say: t('Then the coins: 50 cents. Dollars go before the dot, and cents after it.'), round: r, solved: true },
        { say: t('There are always two digits after the dot. 3 dollars and 5 cents is {n}.', { n: '$3.05' }), round: written(3, 5, ['$3.50', '$0.35', '$5.03']), solved: true },
        yourTurn(written(4, 8, ['$4.80', '$0.48', '$8.04']), t('Your turn! Which price is {d} dollars and {c} cents?', { d: 4, c: 8 })),
      ];
    }
    default: {
      const pay = (price: number, bill: number, others: string[]) =>
        ask(8, `from-${bill}`, { kind: 'pay', price, paid: bill * 100 }, t('This costs {price}. You pay with a {n}-dollar bill. How much change do you get?', { price: dollars(price), n: bill }), dollars(bill * 100 - price), others);
      const r = pay(345, 5, ['$2.55', '$1.45', '$2.45']);
      return [
        { say: t('Count up from the price. First go to the next whole dollar.'), round: r },
        { say: t('{a} more makes {b}. Then {c} more makes {d}.', { a: '55¢', b: '$4.00', c: '$1', d: '$5.00' }), round: r, show: true },
        { say: t('Put the two together: you get {n} back.', { n: '$1.55' }), round: r, solved: true },
        yourTurn(pay(725, 10, ['$3.75', '$2.25', '$2.85']), t('Your turn! Go to the next whole dollar first, and then to 10.')),
      ];
    }
  }
}

function mistake(round: MeasureRound, choice: string): Tip {
  const { scene, answer } = round;
  const off = toCents(choice) - toCents(answer);
  switch (scene.kind) {
    case 'lengths':
      return { say: round.key === 'longest' ? t('Is there one that goes further than that?') : t('Is there one that stops sooner than that?') };
    case 'blocks':
      return { say: t('Not quite. Touch each block once, and count them.'), show: true };
    case 'pickCoin': {
      const { cents, name } = COINS[choice as CoinId];
      return { say: cents === 1 ? t('That is a {coin}. It is worth 1 cent.', { coin: t(name) }) : t('That is a {coin}. It is worth {n} cents.', { coin: t(name), n: cents }) };
    }
    case 'ruler':
      if (scene.start && toCents(choice) === scene.start + scene.length) return { say: t('That is where it stops. But it did not start at 0.') };
      return { say: scene.start ? t('Not quite. Count the spaces between its two ends.') : t('Not quite. Count the spaces, not the marks.'), show: true };
    case 'coins':
      if (round.key === 'more') return { say: t('Not quite. First add up the coins you have. Then count up to the price.'), show: true };
      if (toCents(choice) === scene.coins.length) return { say: t('That is how many coins there are. What is each one worth?'), show: true };
      return { say: off > 0 ? t('That is a little too much. Add one coin at a time.') : t('That is not enough. Add one coin at a time.'), show: true };
    case 'price':
      if (toCents(choice) === scene.cents) return { say: t('That is the price. How much is left from 100 cents?') };
      return off === 10
        ? { say: t('Close! The 5 already used up part of a ten. Count up once more.') }
        : { say: t('Check it: the price and the change should make 100 together.') };
    case 'cash':
      return Math.abs(off) >= 100 ? { say: t('Look at the bills again. How many dollars are there?') } : { say: t('The dollars are right. Add up the coins again.'), show: true };
    case 'written':
      // $4.80 for 8 cents.
      if (scene.cents < 10 && toCents(choice) === scene.dollars * 100 + scene.cents * 10) return { say: t('That is {n} cents. Less than 10 cents needs a 0 after the dot.', { n: scene.cents * 10 }) };
      return { say: t('Dollars go before the dot, and cents go after it.') };
    case 'pay':
      return off === 100
        ? { say: t('That is a dollar too much. The cents already filled up one of the dollars.'), show: true }
        : { say: t('Check it: the price and the change should make {n} together.', { n: dollars(scene.paid) }), show: true };
    default:
      if (off === -100) return { say: t('The cents make more than a dollar. Did you add that one?'), show: true };
      if (off === 100) return { say: t('That is a dollar too much. Do the cents make a new dollar?'), show: true };
      return { say: t('Not quite. Add the dollars, and then the cents.'), show: true };
  }
}

const HOW_COINS: Record<CoinId, () => string> = {
  penny: () => t('It is the brown one.'),
  nickel: () => t('It is thick and smooth, and a bit bigger than the dime.'),
  dime: () => t('It is the smallest of them all.'),
  quarter: () => t('It is the biggest of them all.'),
};

function hint(round: MeasureRound, step: number): Tip {
  const { scene, answer } = round;
  const last = step >= LAST_HINT;
  const tapIt: Tip = { say: t('The answer is {n}. Tap it!', { n: answer }) };
  switch (scene.kind) {
    case 'lengths': {
      const long = round.key === 'longest';
      if (step === 1) return { say: t('They all start on the left. Look at where they stop.') };
      if (!last) return { say: long ? t('Slide your finger along each one. Which takes the longest?') : t('Slide your finger along each one. Which is over first?') };
      return { say: long ? t('This one goes the furthest. Tap it!') : t('This one stops first. Tap it!') };
    }
    case 'blocks':
      if (step === 1) return { say: t('The blocks are as long as it is. Count them.') };
      if (!last) return { say: t('Read the numbers on the blocks. Which one comes last?') };
      return tapIt;
    case 'pickCoin': {
      const coin = answer as CoinId;
      if (step === 1) return { say: t('Look at how big each coin is, and at its color.'), show: false };
      if (!last) return { say: HOW_COINS[coin](), show: false };
      return { say: t('The {coin} is this one. Tap it!', { coin: t(COINS[coin].name) }) };
    }
    case 'ruler':
      if (step === 1) return { say: scene.start ? t('Look at where it starts. It is not at 0.') : t('It starts at 0. Look at where it stops.') };
      if (!last) return { say: scene.start ? t('Count the spaces under it, from one end to the other.') : t('Follow the line at its end down to the ruler, and read the number.') };
      return tapIt;
    case 'coins':
      if (round.key === 'more') {
        if (step === 1) return { say: t('First find out how much you have.'), show: true };
        if (!last) return { say: t('You have {n}. Count up from there to the price.', { n: money(total(scene.coins)) }) };
        return tapIt;
      }
      if (step === 1) return { say: t('What is each coin worth? Start with the one that is worth most.'), show: true };
      if (!last) {
        const first = scene.coins.slice(0, Math.min(2, scene.coins.length - 1));
        return { say: t('Add one coin at a time: {list}, and so on.', { list: runningTotal(first) }) };
      }
      return tapIt;
    case 'price': {
      if (step === 1) return { say: t('One dollar is 100 cents. Count up from the price to 100.') };
      const ten = Math.ceil(scene.cents / 10) * 10;
      if (!last) {
        if (ten === 100 && scene.cents > 90) return { say: t('You are nearly at 100. Count on from {n}, one cent at a time.', { n: scene.cents }) };
        return ten > scene.cents
          ? { say: t('{n} more makes {to}. How much from there to 100?', { n: money(ten - scene.cents), to: money(ten) }) }
          : { say: t('Count by tens from {a} up to 100.', { a: money(scene.cents) }) };
      }
      return tapIt;
    }
    case 'cash':
      if (step === 1) return { say: t('Count the bills first. That is the part before the dot.') };
      if (!last) return { say: t('The bills make {n}. Now add up the coins. They go after the dot.', { n: billsOf(scene.bills) }) };
      return tapIt;
    case 'written':
      if (step === 1) return { say: t('Dollars go before the dot, and cents go after it.'), show: false };
      if (!last) return { say: scene.cents < 10 ? t('There are always two digits after the dot. {n} cents needs a 0 in front.', { n: scene.cents }) : t('Look for {n} after the dot.', { n: scene.cents }), show: false };
      return tapIt;
    case 'pay': {
      if (step === 1) return { say: t('Count up from the price to what you paid.'), show: false };
      const [first] = countUp(scene.price, scene.paid);
      if (!last) return { say: t('{a} more makes {b}. Then go on to {c}.', { a: money(first.add), b: dollars(first.to), c: dollars(scene.paid) }) };
      return tapIt;
    }
    case 'prices': {
      const cents = scene.prices.reduce((sum, p) => sum + (p % 100), 0);
      if (step === 1) return { say: t('Add the dollars, and then the cents.'), show: false };
      if (!last) return { say: cents >= 100 ? t('The cents make {n}. 100 of them are one more dollar.', { n: money(cents) }) : t('The cents make {n}. Now put the dollars in front.', { n: money(cents) }) };
      return tapIt;
    }
  }
}

function reason(round: MeasureRound): Tip {
  const { scene, answer } = round;
  switch (scene.kind) {
    case 'lengths':
      return { say: round.key === 'longest' ? t('Yes! It goes further than the others, so it is the longest.') : t('Yes! It stops before the others, so it is the shortest.') };
    case 'blocks':
      return { say: t('Yes! It is as long as {n} blocks.', { n: answer }) };
    case 'pickCoin': {
      const { name, cents } = COINS[answer as CoinId];
      return { say: cents === 1 ? t('Yes! That is the {coin}. It is worth 1 cent.', { coin: t(name) }) : t('Yes! That is the {coin}. It is worth {n} cents.', { coin: t(name), n: cents }) };
    }
    case 'ruler':
      return { say: t('Yes! From {a} to {b} is {n}.', { a: scene.start, b: scene.start + scene.length, n: answer }) };
    case 'coins':
      if (round.key === 'more') return { say: t('Yes! You have {a}, and {n} more makes {b}.', { a: money(total(scene.coins)), n: answer, b: money(total(scene.coins) + toCents(answer)) }) };
      return { say: t('Yes! Add as you go: {list}.', { list: runningTotal(scene.coins) }) };
    case 'price':
      return { say: t('Yes! {a} and {n} make one dollar.', { a: money(scene.cents), n: answer }) };
    case 'cash':
      return { say: t('Yes! {a} and {n} make {b}.', { a: billsOf(scene.bills), n: money(total(scene.coins)), b: answer }) };
    case 'written':
      return { say: t('Yes! {d} dollars before the dot, and {c} cents after it: {n}.', { d: scene.dollars, c: scene.cents, n: answer }) };
    case 'pay':
      return { say: t('Yes! {a} and {n} make {b}.', { a: dollars(scene.price), n: answer, b: dollars(scene.paid) }) };
    case 'prices':
      return { say: t('Yes! {a} and {b} make {n}.', { a: dollars(scene.prices[0]), b: dollars(scene.prices[1]), n: answer }) };
  }
}

export const measureTeacher: Teacher<MeasureRound> = {
  lesson,
  isRight: (round, choice) => choice === round.answer,
  mistake,
  hint,
  reason,
};
