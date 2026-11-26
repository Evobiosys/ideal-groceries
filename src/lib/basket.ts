import { combinedScore, type Rating } from './scoring';
import type { Weights } from './criteria';
import { effectiveRatings, type Chain } from './product_score';

/**
 * Product shape as stored in src/lib/data/products.json (Task 2 dataset).
 * products.json is data; this type lives with the engine that consumes it.
 * `tier`/`orderUrl` are typed loosely (not the strict A|B|C union from scoring.ts)
 * so the JSON import is directly assignable without a cast.
 */
export interface ProductOfferSource {
  publisher: string;
  year: number;
  tier: string;
  url: string;
  accessed?: number;
}

export interface ProductOffer {
  providerId: string;
  priceEstimate: number;
  note: string;
  orderUrl?: string | null;
  sources: ProductOfferSource[];
}

export interface Product {
  id: string;
  name: string;
  category: string;
  offers: ProductOffer[];
}

export interface BasketItem {
  productId: string;
  quantity: number;
}

export interface ProviderRatings {
  id: string;
  name: string;
  ratings: Rating[];
}

export interface ProviderPlan {
  providerId: string;
  name: string;
  itemsCovered: number;
  totalItems: number;
  cost: number;
  score: number;
}

export interface SplitPlan {
  assignments: Record<string, string>;
  providers: string[];
  cost: number;
  score: number;
}

export interface BasketAnalysis {
  singles: ProviderPlan[];
  bestSingle: ProviderPlan | null;
  split: SplitPlan;
  breakEven: {
    extraCost: number;
    scoreDelta: number;
    extraProviders: number;
    penaltyApplied: number;
  };
}

// Score points subtracted from the split plan per extra distinct provider beyond
// the first, modeling the cost of extra trips/deliveries a single-provider plan avoids.
export const SPLIT_PENALTY_PER_EXTRA_PROVIDER = 3;

export function analyzeBasket(
  basket: BasketItem[],
  products: Product[],
  providerRatings: ProviderRatings[],
  weights: Weights,
  chains?: Chain[]
): BasketAnalysis {
  const totalItems = basket.length;
  const productById = new Map(products.map(p => [p.id, p]));
  const providerRatingsById = new Map(providerRatings.map(pr => [pr.id, pr]));

  // Provider score computed once (per provider, not per item) — this is the wave-2
  // score, and stays the exact fallback/source of truth whenever no chain touches
  // a provider's coverage, guaranteeing bit-identical singles scores without chains.
  const providerInfo = new Map<string, { name: string; score: number }>();
  for (const pr of providerRatings) {
    const { score } = combinedScore(pr.ratings, weights);
    providerInfo.set(pr.id, { name: pr.name, score });
  }

  // A chain applies to an (item, offer) candidate only when both productId and
  // providerId match. combinedScore(effectiveRatings(...)) is cached per
  // (providerId, chainId-or-none) pair since the dataset is small but a provider
  // may recur across many basket items.
  const scoreCache = new Map<string, number>();
  const chainFor = (productId: string, providerId: string): Chain | undefined =>
    chains?.find(c => c.productId === productId && c.providerId === providerId);
  const effectiveScoreFor = (providerId: string, chain: Chain | undefined): number | undefined => {
    const pr = providerRatingsById.get(providerId);
    if (!pr) return undefined; // unrated provider: caller falls back to 0
    const key = `${providerId}::${chain?.id ?? ''}`;
    const cached = scoreCache.get(key);
    if (cached !== undefined) return cached;
    const score = combinedScore(effectiveRatings(pr.ratings, chain), weights).score;
    scoreCache.set(key, score);
    return score;
  };

  // Single-provider plans: how many basket items each provider offers, at what
  // cost, and (with chains) the running sum of per-item effective scores so the
  // final score can be the item-count mean over items covered.
  const coverage = new Map<
    string,
    { itemsCovered: number; cost: number; effectiveScoreSum: number; hadChainMatch: boolean }
  >();
  for (const item of basket) {
    const product = productById.get(item.productId);
    if (!product) continue;
    for (const offer of product.offers) {
      const entry = coverage.get(offer.providerId) ?? {
        itemsCovered: 0,
        cost: 0,
        effectiveScoreSum: 0,
        hadChainMatch: false
      };
      entry.itemsCovered += 1;
      entry.cost += offer.priceEstimate * item.quantity;
      const chain = chainFor(item.productId, offer.providerId);
      if (chain) entry.hadChainMatch = true;
      entry.effectiveScoreSum += effectiveScoreFor(offer.providerId, chain) ?? 0;
      coverage.set(offer.providerId, entry);
    }
  }

  const singles: ProviderPlan[] = [];
  for (const [providerId, cov] of coverage) {
    if (cov.itemsCovered < 1) continue;
    const info = providerInfo.get(providerId);
    if (!info) continue; // unrated provider: no score to compare on, exclude from singles
    // No chain ever matched this provider's coverage: reuse the wave-2 score
    // verbatim (same function call, same inputs) rather than re-deriving it via
    // a sum/divide that could in principle drift from the original float.
    const score = cov.hadChainMatch ? cov.effectiveScoreSum / cov.itemsCovered : info.score;
    singles.push({
      providerId,
      name: info.name,
      itemsCovered: cov.itemsCovered,
      totalItems,
      cost: cov.cost,
      score
    });
  }
  singles.sort((a, b) => b.score - a.score || a.providerId.localeCompare(b.providerId));

  const bestSingle = singles.find(s => s.itemsCovered === totalItems) ?? null;

  // Split plan: per basket item, the offer whose provider scores highest
  // (tie -> cheaper offer, still tied -> first providerId alphabetically).
  const assignments: Record<string, string> = {};
  const perItemScores: number[] = [];
  const providerOrder: string[] = [];
  const seenProviders = new Set<string>();
  let splitCost = 0;

  for (const item of basket) {
    const product = productById.get(item.productId);
    if (!product || product.offers.length === 0) continue;

    let bestOffer: ProductOffer | null = null;
    let bestScore = -Infinity;
    for (const offer of product.offers) {
      const chain = chainFor(item.productId, offer.providerId);
      const score = effectiveScoreFor(offer.providerId, chain) ?? 0;
      if (
        !bestOffer ||
        score > bestScore ||
        (score === bestScore && offer.priceEstimate < bestOffer.priceEstimate) ||
        (score === bestScore &&
          offer.priceEstimate === bestOffer.priceEstimate &&
          offer.providerId < bestOffer.providerId)
      ) {
        bestOffer = offer;
        bestScore = score;
      }
    }
    if (!bestOffer) continue;

    assignments[item.productId] = bestOffer.providerId;
    splitCost += bestOffer.priceEstimate * item.quantity;
    perItemScores.push(bestScore);
    if (!seenProviders.has(bestOffer.providerId)) {
      seenProviders.add(bestOffer.providerId);
      providerOrder.push(bestOffer.providerId);
    }
  }

  const extraProviders = Math.max(0, providerOrder.length - 1);
  const penaltyApplied = SPLIT_PENALTY_PER_EXTRA_PROVIDER * extraProviders;
  const splitScore =
    perItemScores.length > 0
      ? perItemScores.reduce((sum, s) => sum + s, 0) / perItemScores.length - penaltyApplied
      : 0;

  const split: SplitPlan = {
    assignments,
    providers: providerOrder,
    cost: splitCost,
    score: splitScore
  };

  // breakEven compares split against bestSingle; when no provider covers every
  // item, it falls back to the best-scoring partial single (singles are sorted
  // desc by score, so singles[0] is that best partial single).
  const comparisonSingle = bestSingle ?? singles[0] ?? null;

  const breakEven = {
    extraCost: split.cost - (comparisonSingle?.cost ?? 0),
    scoreDelta: split.score - (comparisonSingle?.score ?? 0),
    extraProviders,
    penaltyApplied
  };

  return { singles, bestSingle, split, breakEven };
}
