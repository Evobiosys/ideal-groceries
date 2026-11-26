import { describe, it, expect } from 'vitest';
import products from '../src/lib/data/products.json';
import providers from '../src/lib/data/providers.json';

const CHAIN_IDS = ['billa', 'spar', 'stroeck', 'hofer'];
const VALID = new Set([...providers.map(p => p.id), ...CHAIN_IDS]);

describe('products.json', () => {
  it('has 18-24 products with unique ids', () => {
    expect(products.length).toBeGreaterThanOrEqual(18);
    expect(products.length).toBeLessThanOrEqual(24);
    expect(new Set(products.map(p => p.id)).size).toBe(products.length);
  });
  it('every offer references a known provider, sane price, sourced', () => {
    for (const p of products) {
      expect(p.offers.length).toBeGreaterThanOrEqual(2);
      for (const o of p.offers) {
        expect(VALID.has(o.providerId)).toBe(true);
        expect(o.priceEstimate).toBeGreaterThan(0);
        expect(o.priceEstimate).toBeLessThan(100);
        expect(Math.round(o.priceEstimate * 10)).toBeCloseTo(o.priceEstimate * 10, 5);
        expect(o.sources.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
  it('at least 10 offers carry an orderUrl', () => {
    expect(products.flatMap(p => p.offers).filter(o => o.orderUrl).length).toBeGreaterThanOrEqual(10);
  });
});
