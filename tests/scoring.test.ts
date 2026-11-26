import { describe, it, expect } from 'vitest';
import { CRITERIA, defaultWeights } from '../src/lib/criteria';
import { combinedScore, rank, type Rating } from '../src/lib/scoring';

const src = { publisher: 'test', year: 2026, tier: 'B' as const, url: 'https://example.org' };
const r = (criterionId: any, score: number): Rating =>
  ({ criterionId, score, confidence: 0.9, note: '', sources: [src] });

describe('criteria', () => {
  it('has 14 criteria in spec order, ownership first, price last', () => {
    expect(CRITERIA).toHaveLength(14);
    expect(CRITERIA[0].id).toBe('ownership');
    expect(CRITERIA[CRITERIA.length - 1].id).toBe('price');
  });
  it('default weights follow the rough order: ownership > regenerative > price', () => {
    const w = defaultWeights();
    expect(w.ownership).toBeGreaterThan(w.regenerative);
    expect(w.regenerative).toBeGreaterThan(w.price);
  });
});

describe('combinedScore', () => {
  it('computes the weighted mean over rated criteria', () => {
    const weights = { ...defaultWeights() };
    for (const c of CRITERIA) weights[c.id] = 0;
    weights.ownership = 60; weights.price = 40;
    const { score } = combinedScore([r('ownership', 100), r('price', 50)], weights);
    expect(score).toBeCloseTo(80, 5); // (100*60 + 50*40) / 100
  });
  it('reports coverage as rated weight share of total weight', () => {
    const weights = { ...defaultWeights() };
    for (const c of CRITERIA) weights[c.id] = 10; // total 140
    const { coverage } = combinedScore([r('ownership', 50)], weights);
    expect(coverage).toBeCloseTo(10 / 140, 5);
  });
  it('returns score 0 and coverage 0 for no ratings or all-zero weights', () => {
    expect(combinedScore([], defaultWeights())).toEqual({ score: 0, coverage: 0 });
  });
});

describe('rank', () => {
  it('sorts descending by combined score and attaches score+coverage', () => {
    const weights = defaultWeights();
    const items = [
      { name: 'low', ratings: [r('ownership', 10)] },
      { name: 'high', ratings: [r('ownership', 90)] }
    ];
    const ranked = rank(items, weights);
    expect(ranked[0].name).toBe('high');
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
    expect(ranked[0].coverage).toBeGreaterThan(0);
  });
});
