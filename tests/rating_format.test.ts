import { describe, it, expect } from 'vitest';
import { formatConfidence, formatSource } from '../src/lib/rating_format';

describe('formatConfidence', () => {
  it('bands low/medium/high at 0.55 and 0.75', () => {
    expect(formatConfidence(0.4)).toBe('confidence 0.4 (low)');
    expect(formatConfidence(0.6)).toBe('confidence 0.6 (medium)');
    expect(formatConfidence(0.75)).toBe('confidence 0.75 (high)');
  });
});
describe('formatSource', () => {
  const base = { publisher: 'Falter', year: 2021, tier: 'B' as const, url: 'https://example.org' };
  it('renders publisher, year, tier', () => {
    expect(formatSource(base)).toBe('Falter, 2021 [B]');
  });
  it('marks access-date years', () => {
    expect(formatSource({ ...base, year: 2026, tier: 'C', accessed: 2026 })).toBe('Falter, 2026 (accessed) [C]');
  });
});
