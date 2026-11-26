import { describe, it, expect } from 'vitest';
import { CRITERIA } from '../src/lib/criteria';
import providers from '../src/lib/data/providers.json';

const CATS = ['farm-box','farmers-market','neighborhood-farm','supermarket-delivery','click-collect','food-rescue','delivery-service'];

describe('providers.json', () => {
  it('has >= 10 providers covering all seven categories', () => {
    expect(providers.length).toBeGreaterThanOrEqual(10);
    for (const c of CATS) expect(providers.some(p => p.category === c)).toBe(true);
  });
  it('rates every provider on >= 5 criteria incl. climate and price, all sourced', () => {
    for (const p of providers) {
      expect(p.ratings.length).toBeGreaterThanOrEqual(5);
      const ids = p.ratings.map(r => r.criterionId);
      expect(ids).toContain('climate');
      expect(ids).toContain('price');
      for (const r of p.ratings) {
        expect(r.score).toBeGreaterThanOrEqual(0); expect(r.score).toBeLessThanOrEqual(100);
        expect(r.confidence).toBeGreaterThanOrEqual(0.4);
        expect(r.sources.length).toBeGreaterThanOrEqual(1);
        expect(CRITERIA.map(c => c.id)).toContain(r.criterionId);
      }
    }
  });
  it('has unique ids', () => {
    expect(new Set(providers.map(p => p.id)).size).toBe(providers.length);
  });
});
