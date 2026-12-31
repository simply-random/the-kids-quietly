import { describe, expect, it } from 'vitest';
import { STAGE_LIST } from '../shared/stages';
import { STANDARDS } from '../shared/standards';

describe('Standards shown to parents', () => {
  it('has one from the US and one from China at every age, each with a link and something to say', () => {
    for (const { id } of STAGE_LIST) {
      const [us, china] = STANDARDS[id];
      expect(us.name).toMatch(/^United States/);
      expect(china.name).toMatch(/^China/);
      for (const s of [us, china]) {
        expect(new URL(s.url).protocol).toMatch(/^https?:$/);
        expect(s.goals.length > 0 || s.note).toBeTruthy();
      }
    }
  });
});
