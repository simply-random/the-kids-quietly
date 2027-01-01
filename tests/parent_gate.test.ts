import { expect, it } from 'vitest';
import { makeGateQuestion } from '../shared/ParentGate';

it('asks grown-ups for a two-digit times table, never the same one twice running', () => {
  const answers = new Set<string>();
  let previous: string | undefined;
  for (let i = 0; i < 2000; i++) {
    const { sum, answer } = makeGateQuestion(previous);
    const [a, b] = sum.split(' × ').map(Number);
    expect(answer).toBe(String(a * b));
    expect(answer).toMatch(/^\d\d$/);
    expect(sum).not.toBe(previous);
    previous = sum;
    answers.add(answer);
  }
  expect(answers.size).toBeGreaterThan(15);
});
