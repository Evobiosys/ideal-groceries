import type { CriterionId } from './criteria';
import type { Rating, Source } from './scoring';

export interface StageRating {
  criterionId: CriterionId;
  score: number;
  note: string;
  sources: Source[];
}

export interface ChainStage {
  stage: 'producer' | 'processing' | 'transport' | 'retail';
  known: boolean;
  actor?: string;
  location?: string;
  valuesNotes?: string;
  gap?: string;
  sources?: Source[];
  stageRatings?: StageRating[];
}

export interface Chain {
  id: string;
  product: string;
  productId: string;
  providerId: string;
  stages: ChainStage[];
}

/** knownStages / totalStages, 0..1. */
export function traceabilityShare(chain: Chain): number {
  const total = chain.stages.length;
  if (total === 0) return 0;
  const known = chain.stages.filter(s => s.known).length;
  return known / total;
}

/** 50 + (score - 50) * k, rounded to 1 decimal. */
export function discountToNeutral(score: number, k: number): number {
  const adjusted = 50 + (score - 50) * k;
  return Math.round(adjusted * 10) / 10;
}

interface Contribution {
  scores: number[];
  notes: string[];
  sources: Source[];
}

/** Dedupe sources by URL, keeping first occurrence. */
function dedupeSourcesByUrl(sources: Source[]): Source[] {
  const seenUrls = new Set<string>();
  const result: Source[] = [];
  for (const source of sources) {
    if (!seenUrls.has(source.url)) {
      seenUrls.add(source.url);
      result.push(source);
    }
  }
  return result;
}

/**
 * Without a chain, returns baseRatings unchanged.
 * With a chain: collects stageRatings from known stages only, averages duplicate
 * criterionIds before discounting, replaces the base rating for each covered
 * criterion, appends a traceability rating derived from the chain's known share
 * (never discounted), and passes through uncovered base ratings untouched.
 */
export function effectiveRatings(baseRatings: Rating[], chain: Chain | undefined): Rating[] {
  if (!chain) return baseRatings;

  const total = chain.stages.length;
  const knownStages = chain.stages.filter(s => s.known);
  const known = knownStages.length;
  const k = traceabilityShare(chain);
  const unknown = total - known;

  const contributions = new Map<CriterionId, Contribution>();
  for (const stage of knownStages) {
    for (const sr of stage.stageRatings ?? []) {
      // traceability is derived solely from k below; it is never a stage input,
      // and must never be discounted or averaged like an ordinary criterion.
      if (sr.criterionId === 'traceability') continue;
      let c = contributions.get(sr.criterionId);
      if (!c) {
        c = { scores: [], notes: [], sources: [] };
        contributions.set(sr.criterionId, c);
      }
      c.scores.push(sr.score);
      c.notes.push(sr.note);
      c.sources.push(...sr.sources);
    }
  }

  const suffix = k === 1 ? '' : ` [chain-derived, discounted for ${unknown} unknown of ${total} stages]`;
  const confidence = Math.round(k * 100) / 100;

  const chainRatingFor = (criterionId: CriterionId): Rating => {
    const c = contributions.get(criterionId)!;
    const mean = c.scores.reduce((sum, s) => sum + s, 0) / c.scores.length;
    return {
      criterionId,
      score: discountToNeutral(mean, k),
      confidence,
      note: c.notes.join('; ') + suffix,
      sources: dedupeSourcesByUrl(c.sources)
    };
  };

  const covered = new Set(contributions.keys());
  // Drop any pre-existing 'traceability' base rating here: the synthetic one
  // appended below is the sole source of truth once a chain is attached, so
  // never let a stale base entry coexist alongside it (that would double-count
  // its weight in combinedScore and inflate coverage past 1.0).
  const result: Rating[] = baseRatings
    .filter(r => r.criterionId !== 'traceability')
    .map(r => (covered.has(r.criterionId) ? chainRatingFor(r.criterionId) : r));

  const baseIds = new Set(baseRatings.map(r => r.criterionId));
  for (const criterionId of contributions.keys()) {
    if (!baseIds.has(criterionId)) {
      result.push(chainRatingFor(criterionId));
    }
  }

  result.push({
    criterionId: 'traceability',
    score: Math.round(100 * k),
    confidence: 1,
    note: `${known} of ${total} chain stages established.`,
    sources: []
  });

  return result;
}
