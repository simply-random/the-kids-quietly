import type { TextKey } from './i18n';
import type { StageId } from './stages';

/** Things to do with real money at home, in our own words. Ideas from the same source as the link. */
export const MONEY_TIPS: Record<StageId, readonly TextKey[]> = {
  early: [
    'Play shop at home, and take turns being the customer.',
    'Let your child hand over the money for one small thing.',
    'In the store, say out loud why you are buying one thing and not another.',
  ],
  emerging: [
    'Keep three jars: one to spend, one to save, and one to share.',
    'Before shopping, agree on one small thing your child can choose, and how much it can cost.',
    'Save for something small together, and mark each week on paper.',
  ],
  independent: [
    'Compare two prices together at the store.',
    'Let your child decide about a small amount of money. A small mistake now is a cheap lesson.',
    'Write down what your child is saving for, and how many weeks it will take.',
  ],
  sharp: [
    'Plan a meal or a small party together with a fixed amount to spend.',
    'Look at an ad together. What does it want you to do, and what does it leave out?',
    'Think out loud about a real choice, such as fixing something or buying a new one.',
  ],
};

export const MONEY_TIPS_URL = 'https://www.consumerfinance.gov/consumer-tools/money-as-you-grow/';
