import { describe, it, expect } from 'vitest';
import provenance from '../src/lib/data/provenance.json';
import products from '../src/lib/data/products.json';

const STAGE_ENUM = ['producer', 'processing', 'transport', 'retail'];
const CRITERION_ENUM = [
  'production', 'regional', 'climate', 'regenerative', 'reuse',
  'employees', 'ownership', 'stewardship', 'seasonal', 'natural'
];

const productsById = new Map(products.map((p) => [p.id, p]));

describe('provenance.json', () => {
  it('has exactly 20 chains, each with 3-5 stages from the enum', () => {
    expect(provenance.chains.length).toBe(20);
    for (const chain of provenance.chains) {
      expect(chain.id).toBeTruthy();
      expect(chain.product).toBeTruthy();
      expect(chain.stages.length).toBeGreaterThanOrEqual(3);
      expect(chain.stages.length).toBeLessThanOrEqual(5);
      for (const stage of chain.stages) {
        expect(STAGE_ENUM).toContain(stage.stage);
      }
    }
  });

  it('unique chain ids', () => {
    const ids = provenance.chains.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('unique productIds covering all 20 products.json ids exactly once', () => {
    const productIds = provenance.chains.map((c) => c.productId);
    expect(new Set(productIds).size).toBe(productIds.length);
    const allProductIds = products.map((p) => p.id).sort();
    expect([...productIds].sort()).toEqual(allProductIds);
  });

  it('every chain has a productId matching products.json and a providerId matching one of that product\'s offers', () => {
    for (const chain of provenance.chains) {
      expect(chain.productId).toBeTruthy();
      const product = productsById.get(chain.productId);
      expect(product, `productId ${chain.productId} on chain ${chain.id} not found in products.json`).toBeTruthy();
      expect(chain.providerId).toBeTruthy();
      const offerIds = (product?.offers ?? []).map((o) => o.providerId);
      expect(
        offerIds,
        `providerId ${chain.providerId} on chain ${chain.id} not an offer of ${chain.productId}`
      ).toContain(chain.providerId);
    }
  });

  it('every stage is either known with actor+sources+stageRatings, or unknown with only a gap', () => {
    for (const chain of provenance.chains) {
      for (const stage of chain.stages) {
        if (stage.known) {
          expect(stage.actor).toBeTruthy();
          expect(stage.sources).toBeDefined();
          const sources = stage.sources ?? [];
          expect(sources.length).toBeGreaterThanOrEqual(1);
          for (const source of sources) {
            expect(source.publisher).toBeTruthy();
            expect(typeof source.year).toBe('number');
            expect(['A', 'B', 'C']).toContain(source.tier);
            expect(source.url).toMatch(/^https?:\/\//);
          }

          expect(stage.stageRatings).toBeDefined();
          const stageRatings = stage.stageRatings ?? [];
          expect(stageRatings.length).toBeGreaterThanOrEqual(1);
          for (const rating of stageRatings) {
            expect(rating.criterionId).not.toBe('traceability');
            expect(CRITERION_ENUM).toContain(rating.criterionId);
            expect(typeof rating.score).toBe('number');
            expect(rating.score).toBeGreaterThanOrEqual(0);
            expect(rating.score).toBeLessThanOrEqual(100);
            expect(rating.note).toBeTruthy();
            expect(rating.sources).toBeDefined();
            expect(rating.sources.length).toBeGreaterThanOrEqual(1);
            for (const source of rating.sources) {
              expect(source.publisher).toBeTruthy();
              expect(typeof source.year).toBe('number');
              expect(['A', 'B', 'C']).toContain(source.tier);
              expect(source.url).toMatch(/^https?:\/\//);
            }
          }
        } else {
          expect(stage.gap).toBeTruthy();
          expect(stage.actor).toBeUndefined();
          expect(stage.sources).toBeUndefined();
          expect(stage.stageRatings).toBeUndefined();
        }
      }
    }
  });

  it('at least one chain has an unknown stage (opacity is the point)', () => {
    const hasGap = provenance.chains.some((chain) =>
      chain.stages.some((stage) => !stage.known)
    );
    expect(hasGap).toBe(true);
  });

  it('euLegislation has >= 2 sources including at least one tier A', () => {
    expect(provenance.euLegislation.summary.length).toBeGreaterThan(50);
    expect(provenance.euLegislation.sources.length).toBeGreaterThanOrEqual(2);
    expect(provenance.euLegislation.sources.some((s) => s.tier === 'A')).toBe(true);
  });
});
