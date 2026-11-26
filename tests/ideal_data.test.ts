import { describe, it, expect } from 'vitest';
import { CRITERIA } from '../src/lib/criteria';
import ideal from '../src/lib/data/ideal.json';

describe('ideal.json', () => {
  it('covers all 13 criteria exactly once', () => {
    expect(ideal.ideal.map(i => i.criterionId).sort())
      .toEqual(CRITERIA.map(c => c.id).sort());
  });
  it('has exactly 3 lived examples, each sourced and mapped to criteria', () => {
    expect(ideal.livedExamples).toHaveLength(3);
    for (const ex of ideal.livedExamples) {
      expect(ex.sources.length).toBeGreaterThanOrEqual(2);
      expect(ex.sources.some(s => s.tier === 'A' || s.tier === 'B')).toBe(true);
      expect(ex.embodies.length).toBeGreaterThanOrEqual(2);
      for (const c of ex.embodies) expect(CRITERIA.map(x => x.id)).toContain(c);
    }
  });
});
