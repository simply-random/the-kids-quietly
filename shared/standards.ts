import type { TextKey } from './i18n';
import type { StageId } from './stages';

interface Standard {
  name: TextKey;
  /** What it expects at this age, in short. Where each comes from: docs/standards.md. */
  goals: readonly TextKey[];
  note?: TextKey;
  url: string;
}

const COMMON_CORE = { name: 'United States: Common Core', url: 'https://www.thecorestandards.org/' } as const;
const CHINA_PRIMARY = {
  name: 'China: primary school standards (2022)',
  url: 'http://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html',
} as const;
const CHINA_EARLY = {
  name: 'China: guide for ages 3–6',
  url: 'http://www.moe.gov.cn/srcsite/A06/s3327/201210/t20121009_143254.html',
} as const;

/** The two sets of standards the levels were checked against, at each stage's age. */
export const STANDARDS: Record<StageId, readonly [Standard, Standard]> = {
  early: [
    {
      name: 'United States: Head Start',
      goals: [
        'Count about 10 things',
        'Tell which group has more',
        'Name 18 capital and 15 small letters',
        'Hear rhymes and the first sound in a word',
      ],
      note: 'By age 5. Common Core starts after that.',
      url: 'https://education.delaware.gov/wp-content/uploads/2026/06/elof-ohs-framework.pdf',
    },
    {
      ...CHINA_EARLY,
      goals: ['Count out up to 5 things', 'Compare two groups', 'Enjoy stories and picture books'],
      note: 'It advises against drilling characters early.',
    },
  ],
  emerging: [
    {
      ...COMMON_CORE,
      goals: [
        'Count to 100, then to 120',
        'Add and take away within 20',
        'Understand tens and ones',
        'Know every letter and read short words',
        'Tell time to the hour and half hour',
      ],
      note: 'By about age 7.',
    },
    {
      ...CHINA_EARLY,
      goals: ['Add and take away within 10, using real things', 'Find and make simple patterns', 'Write their own name'],
      note: 'By age 6. Primary school starts after that.',
    },
  ],
  independent: [
    {
      ...COMMON_CORE,
      goals: [
        'Add and take away within 1,000',
        'Know the times tables by heart',
        'Understand simple fractions',
        'Tell time to the minute',
        'Read words with common beginnings and endings',
      ],
      note: 'By about age 9.',
    },
    {
      ...CHINA_PRIMARY,
      goals: [
        'Understand numbers up to 10,000',
        'Do simple multiplication and division',
        'Recognize about 1,600 characters and write 800',
        'Use pinyin and tones',
      ],
      note: 'By about age 8. Taken from summaries, not the original.',
    },
  ],
  sharp: [
    {
      ...COMMON_CORE,
      goals: [
        'Compare fractions and find equal ones',
        'Use decimals like 0.62',
        'Solve problems with several steps',
        'Work out long new words from their parts',
      ],
      note: 'By about age 10.',
    },
    {
      ...CHINA_PRIMARY,
      goals: [],
      note: 'We have not checked its goals for this age. The original lists them.',
    },
  ],
};
