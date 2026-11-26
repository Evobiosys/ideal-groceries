import { describe, it, expect } from 'vitest';
import type { Rating, Source } from '../src/lib/scoring';
import {
  traceabilityShare,
  discountToNeutral,
  effectiveRatings,
  type Chain,
  type ChainStage,
  type StageRating
} from '../src/lib/product_score';

const src = (publisher: string): Source =>
  ({ publisher, year: 2026, tier: 'B', url: `https://example.org/${publisher}` });

const baseRating = (criterionId: any, score: number): Rating =>
  ({ criterionId, score, confidence: 0.9, note: 'base note', sources: [src('base')] });

describe('discountToNeutral', () => {
  it('returns the raw score unchanged when k === 1', () => {
    expect(discountToNeutral(90, 1)).toBe(90);
  });
  it('returns 50 (fully neutral) when k === 0', () => {
    expect(discountToNeutral(90, 0)).toBe(50);
  });
  it('rounds to 1 decimal for fractional k', () => {
    // 50 + (90-50) * (1/3) = 50 + 13.333... = 63.333... -> 63.3
    expect(discountToNeutral(90, 1 / 3)).toBeCloseTo(63.3, 5);
  });
});

describe('traceabilityShare', () => {
  it('computes knownStages / totalStages', () => {
    const chain: Chain = {
      id: 'c1',
      product: 'p',
      productId: 'p1',
      providerId: 'prov1',
      stages: [
        { stage: 'producer', known: true },
        { stage: 'processing', known: false },
        { stage: 'transport', known: true },
        { stage: 'retail', known: false }
      ]
    };
    expect(traceabilityShare(chain)).toBeCloseTo(0.5, 5);
  });

  it('returns 0 for a chain with no stages, without dividing by zero', () => {
    const chain: Chain = { id: 'c-empty', product: 'p', productId: 'p1', providerId: 'prov1', stages: [] };
    expect(traceabilityShare(chain)).toBe(0);
  });
});

describe('effectiveRatings', () => {
  it('returns baseRatings unchanged when chain is undefined', () => {
    const base = [baseRating('ownership', 40), baseRating('production', 20)];
    const result = effectiveRatings(base, undefined);
    expect(result).toBe(base);
  });

  it('discounts, averages duplicate criteria, and appends traceability (fixture from brief)', () => {
    const producerRatings: StageRating[] = [
      { criterionId: 'production', score: 90, note: 'note1', sources: [src('s1')] },
      { criterionId: 'regional', score: 70, note: 'note2', sources: [src('s2')] }
    ];
    const transportRatings: StageRating[] = [
      { criterionId: 'regional', score: 90, note: 'note3', sources: [src('s3')] },
      { criterionId: 'climate', score: 60, note: 'note4', sources: [src('s4')] }
    ];
    const stages: ChainStage[] = [
      { stage: 'producer', known: true, stageRatings: producerRatings },
      { stage: 'processing', known: false, gap: 'no data on processing step' },
      { stage: 'transport', known: true, stageRatings: transportRatings },
      { stage: 'retail', known: false, gap: 'no data on retail step' }
    ];
    const chain: Chain = { id: 'c1', product: 'Apples', productId: 'p1', providerId: 'prov1', stages };

    const base: Rating[] = [baseRating('ownership', 40), baseRating('production', 20)];
    const result = effectiveRatings(base, chain);

    const byId = new Map(result.map(r => [r.criterionId, r]));

    // untouched base rating
    expect(byId.get('ownership')).toEqual(base[0]);

    // production: single contributor, discounted 50 + 40*0.5 = 70
    const production = byId.get('production')!;
    expect(production.score).toBeCloseTo(70, 5);
    expect(production.confidence).toBeCloseTo(0.5, 5);
    expect(production.note).toBe('note1 [chain-derived, discounted for 2 unknown of 4 stages]');
    expect(production.sources).toEqual([src('s1')]);

    // regional: averaged 70 & 90 -> mean 80 -> discounted 50 + 30*0.5 = 65
    const regional = byId.get('regional')!;
    expect(regional.score).toBeCloseTo(65, 5);
    expect(regional.confidence).toBeCloseTo(0.5, 5);
    expect(regional.note).toBe('note2; note3 [chain-derived, discounted for 2 unknown of 4 stages]');
    expect(regional.sources).toEqual([src('s2'), src('s3')]);

    // climate: single contributor, discounted 50 + 10*0.5 = 55
    const climate = byId.get('climate')!;
    expect(climate.score).toBeCloseTo(55, 5);
    expect(climate.confidence).toBeCloseTo(0.5, 5);
    expect(climate.note).toBe('note4 [chain-derived, discounted for 2 unknown of 4 stages]');

    // traceability: 2 of 4 known -> score round(100*0.5) = 50, confidence 1, never discounted
    const traceability = byId.get('traceability')!;
    expect(traceability.score).toBe(50);
    expect(traceability.confidence).toBe(1);
    expect(traceability.note).toBe('2 of 4 chain stages established.');
    expect(traceability.sources).toEqual([]);

    // total: ownership + production (replaced) + regional (new) + climate (new) + traceability (new) = 5
    expect(result).toHaveLength(5);
  });

  it('omits the discount-note suffix when k === 1 (all stages known)', () => {
    const stages: ChainStage[] = [
      {
        stage: 'producer',
        known: true,
        stageRatings: [{ criterionId: 'stewardship', score: 80, note: 'well stewarded', sources: [src('a')] }]
      },
      {
        stage: 'retail',
        known: true,
        stageRatings: [{ criterionId: 'employees', score: 70, note: 'fair treatment', sources: [src('b')] }]
      }
    ];
    const chain: Chain = { id: 'c2', product: 'Bread', productId: 'p2', providerId: 'prov2', stages };
    const result = effectiveRatings([], chain);
    const byId = new Map(result.map(r => [r.criterionId, r]));

    const stewardship = byId.get('stewardship')!;
    expect(stewardship.note).toBe('well stewarded');
    expect(stewardship.score).toBeCloseTo(80, 5); // k = 1 -> no discount
    expect(stewardship.confidence).toBe(1);

    const traceability = byId.get('traceability')!;
    expect(traceability.score).toBe(100);
    expect(traceability.confidence).toBe(1);
    expect(traceability.note).toBe('2 of 2 chain stages established.');
  });

  it('ignores stageRatings on unknown stages entirely', () => {
    const stages: ChainStage[] = [
      { stage: 'producer', known: true, stageRatings: [{ criterionId: 'natural', score: 100, note: 'n', sources: [] }] },
      // an unknown stage should never contribute ratings even if stageRatings is present
      { stage: 'processing', known: false, gap: 'unestablished', stageRatings: [{ criterionId: 'healthy', score: 100, note: 'x', sources: [] }] }
    ];
    const chain: Chain = { id: 'c3', product: 'Milk', productId: 'p3', providerId: 'prov3', stages };
    const result = effectiveRatings([], chain);
    const byId = new Map(result.map(r => [r.criterionId, r]));
    expect(byId.has('healthy')).toBe(false);
    expect(byId.has('natural')).toBe(true);
  });

  it('never treats traceability as an ordinary stage-input criterion (review fix)', () => {
    // A stageRating claiming criterionId 'traceability' must be ignored entirely:
    // no averaging, no discounting, no second traceability entry alongside the
    // synthetic k-derived one.
    const stages: ChainStage[] = [
      {
        stage: 'producer',
        known: true,
        stageRatings: [
          { criterionId: 'traceability', score: 100, note: 'bogus stage-supplied traceability', sources: [src('bad')] },
          { criterionId: 'natural', score: 80, note: 'organic', sources: [src('ok')] }
        ]
      },
      { stage: 'retail', known: false, gap: 'unestablished' }
    ];
    const chain: Chain = { id: 'c4', product: 'Cheese', productId: 'p4', providerId: 'prov4', stages };
    const result = effectiveRatings([], chain);
    const traceabilityEntries = result.filter(r => r.criterionId === 'traceability');

    expect(traceabilityEntries).toHaveLength(1);
    // k = 1/2 -> synthetic traceability, not the bogus stage-supplied 100
    expect(traceabilityEntries[0].score).toBe(50);
    expect(traceabilityEntries[0].note).toBe('1 of 2 chain stages established.');
    expect(traceabilityEntries[0].sources).toEqual([]);

    const natural = result.find(r => r.criterionId === 'natural')!;
    expect(natural.score).toBeCloseTo(65, 5); // 50 + 30*0.5
  });

  it('replaces (never duplicates) a pre-existing traceability base rating (review fix)', () => {
    const stages: ChainStage[] = [
      { stage: 'producer', known: true, stageRatings: [{ criterionId: 'employees', score: 90, note: 'fair', sources: [] }] },
      { stage: 'retail', known: false, gap: 'unestablished' }
    ];
    const chain: Chain = { id: 'c5', product: 'Tea', productId: 'p5', providerId: 'prov5', stages };
    const staleTraceability = baseRating('traceability', 10); // pre-chain placeholder base value
    const base: Rating[] = [baseRating('ownership', 30), staleTraceability];

    const result = effectiveRatings(base, chain);
    const traceabilityEntries = result.filter(r => r.criterionId === 'traceability');

    expect(traceabilityEntries).toHaveLength(1);
    expect(traceabilityEntries[0]).not.toEqual(staleTraceability);
    expect(traceabilityEntries[0].score).toBe(50); // k = 1/2 -> round(100*0.5)
    expect(traceabilityEntries[0].note).toBe('1 of 2 chain stages established.');

    const ownership = result.find(r => r.criterionId === 'ownership')!;
    expect(ownership).toEqual(base[0]); // untouched, unrelated criterion
  });

  it('tolerates a known stage with no stageRatings field at all', () => {
    const stages: ChainStage[] = [
      { stage: 'producer', known: true }, // no stageRatings key
      { stage: 'retail', known: true, stageRatings: [] } // present but empty
    ];
    const chain: Chain = { id: 'c6', product: 'Rice', productId: 'p6', providerId: 'prov6', stages };
    const base: Rating[] = [baseRating('ownership', 55)];

    const result = effectiveRatings(base, chain);
    const byId = new Map(result.map(r => [r.criterionId, r]));

    expect(byId.get('ownership')).toEqual(base[0]); // no chain contributions -> untouched
    const traceability = byId.get('traceability')!;
    expect(traceability.score).toBe(100); // both stages known -> k = 1
    expect(traceability.note).toBe('2 of 2 chain stages established.');
    expect(result).toHaveLength(2); // ownership + traceability only
  });

  it('dedupes sources by URL when two stages cite the same URL for one criterion', () => {
    // Regression test: when two known stages both cite the same URL for the same criterion,
    // the resulting rating should have exactly one source with that URL, not two.
    // Real case: chain zurueck-zum-ursprung-brot, criterion ownership, both stages cite
    // .../rueckverfolgung/ URL
    const commonUrl = 'https://example.org/rueckverfolgung/';
    const stages: ChainStage[] = [
      {
        stage: 'producer',
        known: true,
        stageRatings: [
          { criterionId: 'ownership', score: 80, note: 'producer note', sources: [{ publisher: 'p1', year: 2026, tier: 'B', url: commonUrl }] }
        ]
      },
      {
        stage: 'processing',
        known: true,
        stageRatings: [
          { criterionId: 'ownership', score: 85, note: 'processor note', sources: [{ publisher: 'p2', year: 2026, tier: 'B', url: commonUrl }] }
        ]
      }
    ];
    const chain: Chain = { id: 'c7', product: 'Brot', productId: 'p7', providerId: 'prov7', stages };
    const result = effectiveRatings([], chain);

    const ownershipRating = result.find(r => r.criterionId === 'ownership')!;
    expect(ownershipRating).toBeDefined();
    expect(ownershipRating.sources).toHaveLength(1);
    expect(ownershipRating.sources[0].url).toBe(commonUrl);
  });

  it('dedupes all sources across all chains in provenance.json (sweep test)', async () => {
    // Sweep test: load the actual provenance data and verify that effectiveRatings
    // produces no duplicate source URLs in any rating for any chain.
    const provenanceModule = await import('../src/lib/data/provenance.json');
    const provenance = provenanceModule.default as { chains: Chain[] };

    for (const chain of provenance.chains) {
      const ratings = effectiveRatings([], chain);
      for (const rating of ratings) {
        const urls = rating.sources.map(s => s.url);
        const uniqueUrls = new Set(urls);
        expect(uniqueUrls.size).toBe(urls.length);
        if (uniqueUrls.size !== urls.length) {
          throw new Error(`Chain ${chain.id}, criterion ${rating.criterionId} has duplicate source URLs: ${urls}`);
        }
      }
    }
  });
});
