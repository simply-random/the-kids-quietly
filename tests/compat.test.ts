import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { flexGapFallback } from '../vite.compat';

const run = (css: string) => postcss([flexGapFallback]).process(css, { from: undefined }).css.replace(/\s+/g, ' ');

describe('Spacing for browsers that ignore gap between flex items', () => {
  it('adds margins in the direction of the row or column', () => {
    expect(run('.a { display: flex; gap: 8px }')).toContain('.no-flex-gap .a > * + * { margin-top: 0; margin-left: 8px');
    expect(run('.a { display: flex; flex-direction: column; gap: 8px }')).toContain(
      '.no-flex-gap .a > * + * { margin-top: 8px; margin-left: 0',
    );
    expect(run('.a { display: flex; flex-wrap: wrap; gap: 8px }')).toContain('.no-flex-gap .a > * { margin: calc(8px / 2)');
  });

  it('follows changes in media queries and variants, and leaves grids alone', () => {
    const css = '.a { display: flex; flex-direction: column; gap: 8px }';
    expect(run(`${css} @media (max-width: 420px) { .a { gap: 4px } }`)).toContain('margin-top: 4px');
    expect(run(`${css} .b--x .a { flex-direction: row; gap: 6px }`)).toContain('.no-flex-gap .b--x .a > * + * { margin-top: 0; margin-left: 6px');
    expect(run('.g { display: grid; gap: 8px }')).not.toContain('no-flex-gap');
  });
});
