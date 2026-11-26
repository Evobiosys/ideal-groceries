import { describe, it, expect } from 'vitest';
import markets from '../src/lib/data/supermarkets.json';

describe('supermarkets.json', () => {
  it('holds exactly Billa, Spar, Ströck, Hofer in this order', () => {
    expect(markets.map(m => m.name)).toEqual(['Billa', 'Spar', 'Ströck', 'Hofer']);
  });
  it('each has >= 8 sourced ratings incl. climate, price, regenerative, ownership', () => {
    for (const m of markets) {
      expect(m.ratings.length).toBeGreaterThanOrEqual(8);
      const ids = m.ratings.map(r => r.criterionId);
      for (const must of ['climate', 'price', 'regenerative', 'ownership']) expect(ids).toContain(must);
      for (const r of m.ratings) expect(r.sources.length).toBeGreaterThanOrEqual(1);
    }
  });
  it('each has an analysis and exactly 3 gaps', () => {
    for (const m of markets) {
      expect(m.regenerativeAnalysis.split(/[.!?]\s/).length).toBeGreaterThanOrEqual(3);
      expect(m.gapToIdeal).toHaveLength(3);
    }
  });
});
