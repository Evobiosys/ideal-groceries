export type CriterionId =
  | 'ownership' | 'stewardship' | 'traceability' | 'abundance' | 'production' | 'climate'
  | 'employees' | 'regenerative' | 'reuse' | 'regional' | 'seasonal'
  | 'natural' | 'healthy' | 'price';

export interface Criterion {
  id: CriterionId;
  label: string;
  description: string;
  defaultWeight: number;
}

export const CRITERIA: Criterion[] = [
  {
    id: 'ownership',
    label: 'Ownership',
    description: 'Commons ownership scores best, followed by collective, indigenous, family enterprises, and SMEs over large corporations.',
    defaultWeight: 95
  },
  {
    id: 'stewardship',
    label: 'Stewardship',
    description: 'Non-extractive stewardship with environmental, social, and governance considerations.',
    defaultWeight: 90
  },
  {
    id: 'traceability',
    label: 'Traceability',
    description: 'How fully the supply chain from shop to producer is established; a fully traced chain scores high, an opaque one low.',
    defaultWeight: 85
  },
  {
    id: 'abundance',
    label: 'Abundance',
    description: 'Sourced from regions that themselves have abundance.',
    defaultWeight: 85
  },
  {
    id: 'production',
    label: 'Production',
    description: 'Permaculture production scores best, then organic, then vegan production.',
    defaultWeight: 82
  },
  {
    id: 'climate',
    label: 'Climate',
    description: 'Lower climate impact scores higher; vegan production scores best because feed conversion wastes land that could grow food directly.',
    defaultWeight: 80
  },
  {
    id: 'employees',
    label: 'Employees',
    description: 'Treats employees well, especially through education and skill development support.',
    defaultWeight: 75
  },
  {
    id: 'regenerative',
    label: 'Regenerative',
    description: 'Regenerative production is valued more highly than merely sustainable production.',
    defaultWeight: 72
  },
  {
    id: 'reuse',
    label: 'Reuse',
    description: 'Reuse opportunities score higher than recycle-only solutions.',
    defaultWeight: 65
  },
  {
    id: 'regional',
    label: 'Regional',
    description: 'Vienna sources score highest, then Austria, then neighboring regions, considering transportation and local economy.',
    defaultWeight: 62
  },
  {
    id: 'seasonal',
    label: 'Seasonal',
    description: 'Seasonal sourcing aligns with local growing cycles.',
    defaultWeight: 55
  },
  {
    id: 'natural',
    label: 'Natural',
    description: 'Non-artificial, non-chemical products without synthetic additives.',
    defaultWeight: 50
  },
  {
    id: 'healthy',
    label: 'Healthy',
    description: 'No known unhealthy or controversial ingredients.',
    defaultWeight: 48
  },
  {
    id: 'price',
    label: 'Price',
    description: 'Lower price scores higher, though weight importance is customizable.',
    defaultWeight: 40
  }
];

export type Weights = Record<CriterionId, number>;

export function defaultWeights(): Weights {
  const weights: Weights = {} as Weights;
  for (const criterion of CRITERIA) {
    weights[criterion.id] = criterion.defaultWeight;
  }
  return weights;
}
