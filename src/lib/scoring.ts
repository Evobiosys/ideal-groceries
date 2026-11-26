import type { CriterionId, Weights } from './criteria';

export interface Source {
  publisher: string;
  year: number;
  tier: 'A' | 'B' | 'C';
  url: string;
  /**
   * Optional: the year this source was actually retrieved/verified, for pages with
   * no discoverable publish or last-updated date (e.g. evergreen product/FAQ pages).
   * When present, `year` may be an access-date stand-in rather than a confirmed
   * publish date; the rating's `note` says so explicitly in that case. When absent,
   * `year` is a verified publish or last-updated date.
   */
  accessed?: number;
}

export interface Rating {
  criterionId: CriterionId;
  score: number;
  confidence: number;
  note: string;
  sources: Source[];
}

export interface Scored {
  score: number;
  coverage: number;
}

export function combinedScore(ratings: Rating[], weights: Weights): Scored {
  // Calculate total weight
  const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);

  if (totalWeight === 0 || ratings.length === 0) {
    return { score: 0, coverage: 0 };
  }

  // Calculate weighted sum and rated weight sum
  let weightedSum = 0;
  let ratedWeight = 0;

  for (const rating of ratings) {
    const weight = weights[rating.criterionId];
    if (weight > 0) {
      weightedSum += rating.score * weight;
      ratedWeight += weight;
    }
  }

  // Guard against division by zero
  if (ratedWeight === 0) {
    return { score: 0, coverage: 0 };
  }

  const score = weightedSum / ratedWeight;
  const coverage = ratedWeight / totalWeight;

  return { score, coverage };
}

export function rank<T extends { ratings: Rating[] }>(
  items: T[],
  weights: Weights
): (T & Scored)[] {
  // Map items through combinedScore and attach score+coverage
  const scored = items.map(item => ({
    ...item,
    ...combinedScore(item.ratings, weights)
  }));

  // Sort descending by score, then by coverage for stable tiebreak
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.coverage - a.coverage;
  });

  return scored;
}
