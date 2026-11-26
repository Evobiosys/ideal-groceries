import { describe, it, expect } from 'vitest';
import { CRITERIA, type Weights } from '../src/lib/criteria';
import type { Rating } from '../src/lib/scoring';
import type { Chain } from '../src/lib/product_score';
import {
  analyzeBasket,
  SPLIT_PENALTY_PER_EXTRA_PROVIDER,
  type BasketItem,
  type ProviderRatings,
  type Product
} from '../src/lib/basket';

// Weights isolating a single criterion ('ownership') so each provider's combinedScore
// equals its ownership rating exactly, for deterministic hand-computed fixtures.
function ownershipOnlyWeights(): Weights {
  const w = {} as Weights;
  for (const c of CRITERIA) w[c.id] = 0;
  w.ownership = 100;
  return w;
}

// Weights setting exactly the given criteria to the given values, all others 0 —
// generalization of ownershipOnlyWeights for the traceability-heavy fixture below.
function weightsWith(overrides: Partial<Weights>): Weights {
  const w = {} as Weights;
  for (const c of CRITERIA) w[c.id] = 0;
  Object.assign(w, overrides);
  return w;
}

function ratingFor(score: number): Rating[] {
  return [
    {
      criterionId: 'ownership',
      score,
      confidence: 0.9,
      note: 'fixture rating',
      sources: [{ publisher: 'Fixture', year: 2026, tier: 'C', url: 'https://example.test/fixture' }]
    }
  ];
}

const providerRatings: ProviderRatings[] = [
  { id: 'A', name: 'Provider A', ratings: ratingFor(90) },
  { id: 'B', name: 'Provider B', ratings: ratingFor(60) },
  { id: 'C', name: 'Provider C', ratings: ratingFor(80) }
];

const p1: Product = {
  id: 'p1',
  name: 'Product 1',
  category: 'fixture',
  offers: [
    { providerId: 'A', priceEstimate: 2.0, note: '', sources: [] },
    { providerId: 'B', priceEstimate: 1.0, note: '', sources: [] }
  ]
};

const p2: Product = {
  id: 'p2',
  name: 'Product 2',
  category: 'fixture',
  offers: [
    { providerId: 'B', priceEstimate: 1.0, note: '', sources: [] },
    { providerId: 'C', priceEstimate: 1.5, note: '', sources: [] }
  ]
};

const products: Product[] = [p1, p2];
const weights = ownershipOnlyWeights();

describe('analyzeBasket: brief fixture (p1: A@2.0/B@1.0, p2: B@1.0/C@1.5)', () => {
  const basket: BasketItem[] = [
    { productId: 'p1', quantity: 1 },
    { productId: 'p2', quantity: 1 }
  ];

  it('scores providers via combinedScore under ownership-only weights (A 90, B 60, C 80)', () => {
    const { singles } = analyzeBasket(basket, products, providerRatings, weights);
    const byId = Object.fromEntries(singles.map(s => [s.providerId, s.score]));
    expect(byId.A).toBe(90);
    expect(byId.B).toBe(60);
    expect(byId.C).toBe(80);
  });

  it('bestSingle is B, the only provider covering both items, cost 2.0', () => {
    const { bestSingle } = analyzeBasket(basket, products, providerRatings, weights);
    expect(bestSingle).not.toBeNull();
    expect(bestSingle!.providerId).toBe('B');
    expect(bestSingle!.cost).toBe(2.0);
    expect(bestSingle!.score).toBe(60);
    expect(bestSingle!.itemsCovered).toBe(2);
    expect(bestSingle!.totalItems).toBe(2);
  });

  it('singles sorted by score desc: A(90), C(80), B(60)', () => {
    const { singles } = analyzeBasket(basket, products, providerRatings, weights);
    expect(singles.map(s => s.providerId)).toEqual(['A', 'C', 'B']);
  });

  it('split plan assigns p1->A, p2->C, providers [A,C], cost 3.5, score 82', () => {
    const { split } = analyzeBasket(basket, products, providerRatings, weights);
    expect(split.assignments).toEqual({ p1: 'A', p2: 'C' });
    expect(split.providers.slice().sort()).toEqual(['A', 'C']);
    expect(split.cost).toBe(3.5);
    expect(split.score).toBe(82);
  });

  it('breakEven: extraCost 1.5, scoreDelta 22, extraProviders 1, penaltyApplied 3', () => {
    const { breakEven } = analyzeBasket(basket, products, providerRatings, weights);
    expect(breakEven.extraCost).toBe(1.5);
    expect(breakEven.scoreDelta).toBe(22);
    expect(breakEven.extraProviders).toBe(1);
    expect(breakEven.penaltyApplied).toBe(3);
    expect(breakEven.penaltyApplied).toBe(SPLIT_PENALTY_PER_EXTRA_PROVIDER * breakEven.extraProviders);
  });
});

describe('analyzeBasket: item-count weighting (quantity must not weight the split score)', () => {
  // p3: A@1.0, B@0.50 (mirrors p1's ordering: A has higher provider score)
  const p3: Product = {
    id: 'p3',
    name: 'Product 3',
    category: 'fixture',
    offers: [
      { providerId: 'A', priceEstimate: 1.0, note: '', sources: [] },
      { providerId: 'B', priceEstimate: 0.5, note: '', sources: [] }
    ]
  };
  const threeProducts = [p1, p2, p3];
  const basket: BasketItem[] = [
    { productId: 'p1', quantity: 1 },
    { productId: 'p2', quantity: 1 },
    { productId: 'p3', quantity: 1 }
  ];

  it('split assigns p1->A, p2->C, p3->A; score is the per-item mean (90+80+90)/3 minus penalty, not the per-provider mean', () => {
    const { split } = analyzeBasket(basket, threeProducts, providerRatings, weights);
    expect(split.assignments).toEqual({ p1: 'A', p2: 'C', p3: 'A' });
    expect(split.providers.slice().sort()).toEqual(['A', 'C']);
    // Per-item mean: (90 + 80 + 90) / 3 = 86.666..., minus 3 (one extra provider) = 83.666...
    // A per-provider (not per-item) mean would wrongly give (90+80)/2 - 3 = 82.
    expect(split.score).toBeCloseTo(83.6666667, 5);
  });
});

describe('analyzeBasket: offer tie-breaks (equal provider score)', () => {
  const tiedRatings: ProviderRatings[] = [
    { id: 'X', name: 'Provider X', ratings: ratingFor(70) },
    { id: 'Y', name: 'Provider Y', ratings: ratingFor(70) }
  ];

  it('equal score, different price -> cheaper offer wins', () => {
    const product: Product = {
      id: 'tie-price',
      name: 'Tie Price',
      category: 'fixture',
      offers: [
        { providerId: 'Y', priceEstimate: 3.0, note: '', sources: [] },
        { providerId: 'X', priceEstimate: 2.0, note: '', sources: [] }
      ]
    };
    const basket: BasketItem[] = [{ productId: 'tie-price', quantity: 1 }];
    const { split } = analyzeBasket(basket, [product], tiedRatings, weights);
    expect(split.assignments['tie-price']).toBe('X');
    expect(split.cost).toBe(2.0);
  });

  it('equal score, equal price -> alphabetically first providerId wins', () => {
    const product: Product = {
      id: 'tie-both',
      name: 'Tie Both',
      category: 'fixture',
      offers: [
        { providerId: 'Y', priceEstimate: 2.0, note: '', sources: [] },
        { providerId: 'X', priceEstimate: 2.0, note: '', sources: [] }
      ]
    };
    const basket: BasketItem[] = [{ productId: 'tie-both', quantity: 1 }];
    const { split } = analyzeBasket(basket, [product], tiedRatings, weights);
    expect(split.assignments['tie-both']).toBe('X');
  });
});

describe('analyzeBasket: bestSingle null (no provider covers all items)', () => {
  // p4 offered only by C, so of {A, B, C} none covers both p1 and p4.
  const p4: Product = {
    id: 'p4',
    name: 'Product 4',
    category: 'fixture',
    offers: [{ providerId: 'C', priceEstimate: 1.0, note: '', sources: [] }]
  };
  const basket: BasketItem[] = [
    { productId: 'p1', quantity: 1 },
    { productId: 'p4', quantity: 1 }
  ];

  it('bestSingle is null; breakEven falls back to the best partial single (A, score 90)', () => {
    const { bestSingle, singles, split, breakEven } = analyzeBasket(basket, [p1, p4], providerRatings, weights);
    expect(bestSingle).toBeNull();
    expect(singles[0].providerId).toBe('A');
    expect(singles[0].score).toBe(90);
    // split: p1->A (score90 vs B score60), p4->C (only offer) => providers [A,C], cost 2.0+1.0=3.0
    // score = mean(90,80) - 3 = 82
    expect(split.providers.slice().sort()).toEqual(['A', 'C']);
    expect(split.cost).toBe(3.0);
    expect(split.score).toBe(82);
    expect(breakEven.extraCost).toBe(1.0); // 3.0 - 2.0 (A's single cost)
    expect(breakEven.scoreDelta).toBe(-8); // 82 - 90
    expect(breakEven.extraProviders).toBe(1);
    expect(breakEven.penaltyApplied).toBe(3);
  });
});

describe('analyzeBasket: edge cases', () => {
  it('empty basket: singles [], bestSingle null, split cost 0, breakEven all finite', () => {
    const { singles, bestSingle, split, breakEven } = analyzeBasket([], products, providerRatings, weights);
    expect(singles).toEqual([]);
    expect(bestSingle).toBeNull();
    expect(split.cost).toBe(0);
    expect(split.score).toBe(0);
    expect(split.providers).toEqual([]);
    expect(Number.isFinite(breakEven.extraCost)).toBe(true);
    expect(Number.isFinite(breakEven.scoreDelta)).toBe(true);
    expect(Number.isFinite(breakEven.extraProviders)).toBe(true);
    expect(Number.isFinite(breakEven.penaltyApplied)).toBe(true);
  });

  it('quantity 2 doubles cost but leaves score unchanged (item count, not quantity, weights score)', () => {
    const basketQty1: BasketItem[] = [{ productId: 'p1', quantity: 1 }];
    const basketQty2: BasketItem[] = [{ productId: 'p1', quantity: 2 }];
    const result1 = analyzeBasket(basketQty1, products, providerRatings, weights);
    const result2 = analyzeBasket(basketQty2, products, providerRatings, weights);

    const single1 = result1.singles.find(s => s.providerId === 'A')!;
    const single2 = result2.singles.find(s => s.providerId === 'A')!;
    expect(single1.cost).toBe(2.0);
    expect(single2.cost).toBe(4.0);
    expect(single1.score).toBe(single2.score);

    expect(result1.split.cost).toBe(2.0);
    expect(result2.split.cost).toBe(4.0);
    expect(result1.split.score).toBe(result2.split.score);
  });
});

describe('analyzeBasket: all offering providers unrated (no matching providerRatings entry)', () => {
  // Mirrors the real dataset's billa/hofer/spar/stroeck shape: offers exist for
  // these providerIds but providerRatings carries no entry for any of them.
  it('degrades safely: empty singles, null bestSingle, split falls back to price/alphabetical tie-break at score 0, breakEven compares against null cleanly', () => {
    const basket: BasketItem[] = [
      { productId: 'p1', quantity: 1 },
      { productId: 'p2', quantity: 1 }
    ];
    const { singles, bestSingle, split, breakEven } = analyzeBasket(basket, products, [], weights);

    expect(singles).toEqual([]);
    expect(bestSingle).toBeNull();

    // p1: A@2.0 vs B@1.0, both score 0 (unrated) -> cheaper wins -> B
    // p2: B@1.0 vs C@1.5, both score 0 (unrated) -> cheaper wins -> B
    expect(split.assignments).toEqual({ p1: 'B', p2: 'B' });
    expect(split.providers).toEqual(['B']);
    expect(split.cost).toBe(2.0);
    expect(split.score).toBe(0);

    expect(breakEven.extraCost).toBe(2.0); // split.cost - 0 (no comparison single available)
    expect(breakEven.scoreDelta).toBe(0); // split.score - 0
    expect(breakEven.extraProviders).toBe(0);
    expect(breakEven.penaltyApplied).toBe(0);
  });
});

describe('analyzeBasket: penaltyApplied is 0 for a single-distinct-provider split', () => {
  it('single-item basket assigns one provider, so no extra-provider penalty applies', () => {
    const basket: BasketItem[] = [{ productId: 'p1', quantity: 1 }];
    const { split, breakEven } = analyzeBasket(basket, products, providerRatings, weights);

    expect(split.providers).toEqual(['A']); // only one distinct provider assigned
    expect(breakEven.extraProviders).toBe(0);
    expect(breakEven.penaltyApplied).toBe(0);
  });
});

// --- Task 3: chains integration (backward-compatible optional 5th argument) ---

describe('analyzeBasket: chains integration (Task 3)', () => {
  const basket: BasketItem[] = [
    { productId: 'p1', quantity: 1 },
    { productId: 'p2', quantity: 1 }
  ];

  // (a) no-chains call equals wave-2 numbers exactly, reusing the wave-2 fixture
  // (p1: A@2.0/B@1.0, p2: B@1.0/C@1.5; providers A=90, B=60, C=80).
  it('(a) passing chains=undefined reproduces wave-2 numbers exactly', () => {
    const result = analyzeBasket(basket, products, providerRatings, weights, undefined);
    const byId = Object.fromEntries(result.singles.map(s => [s.providerId, s.score]));
    expect(byId).toEqual({ A: 90, B: 60, C: 80 });
    expect(result.bestSingle!.providerId).toBe('B');
    expect(result.bestSingle!.score).toBe(60);
    expect(result.split.assignments).toEqual({ p1: 'A', p2: 'C' });
    expect(result.split.score).toBe(82); // (90 + 80) / 2 - 3, same as the undecorated call
    expect(result.breakEven.scoreDelta).toBe(22);
  });

  // (b) a chain on (p1, A) with a fully-known single stage rating ownership=30
  // (k=1 -> no discount, discountToNeutral(30,1)=30) replaces A's ownership rating
  // (base 90) for p1 only. A's effective score on p1 drops to 30, below B's
  // unchanged 60, flipping p1's split assignment from A (wave-2) to B.
  // p2 is untouched (chain.productId is 'p1', never matches p2's offers), so
  // p2 -> C (score 80) exactly as in wave-2.
  const chainLowersA: Chain = {
    id: 'chain-p1-A',
    product: 'Product 1',
    productId: 'p1',
    providerId: 'A',
    stages: [
      {
        stage: 'producer',
        known: true,
        stageRatings: [
          { criterionId: 'ownership', score: 30, note: 'chain-verified ownership is worse than the base rating', sources: [] }
        ]
      }
    ]
  };

  it('(b) a chain that lowers A below B flips the p1 assignment from A to B', () => {
    const { split, singles } = analyzeBasket(basket, products, providerRatings, weights, [chainLowersA]);
    // p1: A effective = discountToNeutral(30, 1) = 30 (< B's unchanged 60) -> B wins p1.
    // p2: B and C unchanged (60 and 80) -> C wins p2, exactly as wave-2.
    expect(split.assignments).toEqual({ p1: 'B', p2: 'C' });
    expect(split.providers.slice().sort()).toEqual(['B', 'C']);
    // split.score = mean(60, 80) - penalty(1 extra provider * 3) = 70 - 3 = 67.
    expect(split.score).toBe(67);

    // The chain also feeds A's singles score: A covers only p1 in this fixture,
    // so its item-count mean degenerates to that single chain-adjusted score.
    const aSingle = singles.find(s => s.providerId === 'A')!;
    expect(aSingle.score).toBe(30);
  });

  // (c) a chain whose traceability rating, under a traceability-heavy weighting,
  // raises a fully-traced provider's score above an untraced competitor that
  // ties it on the shared base criterion.
  const dTracedWeights = weightsWith({ ownership: 20, traceability: 80 });
  const providerRatingsDE: ProviderRatings[] = [
    { id: 'D', name: 'Provider D (untraced)', ratings: [{ criterionId: 'ownership', score: 50, confidence: 0.9, note: 'd', sources: [] }] },
    { id: 'E', name: 'Provider E (traced)', ratings: [{ criterionId: 'ownership', score: 50, confidence: 0.9, note: 'e', sources: [] }] }
  ];
  const p5: Product = {
    id: 'p5',
    name: 'Product 5',
    category: 'fixture',
    offers: [
      { providerId: 'D', priceEstimate: 1.0, note: '', sources: [] },
      { providerId: 'E', priceEstimate: 1.0, note: '', sources: [] }
    ]
  };
  const chainFullyTracedE: Chain = {
    id: 'chain-p5-E',
    product: 'Product 5',
    productId: 'p5',
    providerId: 'E',
    stages: [{ stage: 'producer', known: true }] // no stageRatings: only the traceability rating (k=1) contributes
  };

  it('(c) a fully-traced chain plus a heavy traceability weight raises E above untraced D', () => {
    const basket5: BasketItem[] = [{ productId: 'p5', quantity: 1 }];

    // Without chains: both D and E have only the ownership rating (50); traceability
    // never appears so its 80-weight is simply unused -> both score 50, tied.
    const withoutChains = analyzeBasket(basket5, [p5], providerRatingsDE, dTracedWeights);
    const byIdNoChain = Object.fromEntries(withoutChains.singles.map(s => [s.providerId, s.score]));
    expect(byIdNoChain).toEqual({ D: 50, E: 50 });

    // With E's fully-known chain: effectiveRatings appends traceability = round(100*1) = 100
    // (ownership untouched, no stageRatings). combinedScore = (50*20 + 100*80) / 100 = 90.
    // D is unaffected (chain.providerId is 'E', never matches D's offer).
    const withChain = analyzeBasket(basket5, [p5], providerRatingsDE, dTracedWeights, [chainFullyTracedE]);
    const byId = Object.fromEntries(withChain.singles.map(s => [s.providerId, s.score]));
    expect(byId.D).toBe(50);
    expect(byId.E).toBe(90);
    expect(byId.E).toBeGreaterThan(byId.D);
  });

  // (d) a chain-free provider's singles score is identical whether or not the
  // chains argument is passed. Reuses (b)'s chain, which matches only (p1, A);
  // C never offers p1, so its coverage (p2 only) never sees a chain match.
  it('(d) a chain-free provider (C) has an identical singles score with or without chains', () => {
    const withoutChains = analyzeBasket(basket, products, providerRatings, weights);
    const withChains = analyzeBasket(basket, products, providerRatings, weights, [chainLowersA]);

    const cWithout = withoutChains.singles.find(s => s.providerId === 'C')!;
    const cWith = withChains.singles.find(s => s.providerId === 'C')!;
    expect(cWithout.score).toBe(80); // wave-2 provider score for C, unchanged
    expect(cWith.score).toBe(80); // degenerates to the exact wave-2 score: no matching chain
    expect(cWith.score).toBe(cWithout.score);
  });
});
