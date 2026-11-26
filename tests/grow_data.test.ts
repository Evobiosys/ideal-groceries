import { describe, it, expect } from 'vitest';
import grow from '../src/lib/data/grow.json';

describe('grow.json', () => {
  it('has 6-9 crops with unique ids', () => {
    expect(grow.crops.length).toBeGreaterThanOrEqual(6);
    expect(grow.crops.length).toBeLessThanOrEqual(9);
    expect(new Set(grow.crops.map((c) => c.id)).size).toBe(grow.crops.length);
  });

  it('every crop has a valid difficulty, boolean flags, days in range, and >= 1 source', () => {
    for (const crop of grow.crops) {
      expect(crop.name).toBeTruthy();
      expect(crop.whyHome).toBeTruthy();
      expect(['easy', 'medium']).toContain(crop.difficulty);
      expect(typeof crop.yearRound).toBe('boolean');
      expect(typeof crop.indoorOk).toBe('boolean');
      expect(crop.daysToHarvest).toBeGreaterThanOrEqual(7);
      expect(crop.daysToHarvest).toBeLessThanOrEqual(120);
      expect(crop.sources.length).toBeGreaterThanOrEqual(1);
      for (const source of crop.sources) {
        expect(source.publisher).toBeTruthy();
        expect(typeof source.year).toBe('number');
        expect(['A', 'B', 'C']).toContain(source.tier);
        expect(source.url).toMatch(/^https?:\/\//);
      }
    }
  });
});
