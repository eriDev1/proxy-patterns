import { describe, expect, it } from 'vitest';
import { buildWorkload } from '../../src/benchmark/workload';

describe('buildWorkload', () => {
  const options = { requests: 500, uniqueQueries: 5, distribution: 'zipf' as const, seed: 7 };

  it('is deterministic for the same seed', () => {
    expect(buildWorkload(options)).toEqual(buildWorkload(options));
  });

  it('only uses the requested number of distinct queries', () => {
    expect(new Set(buildWorkload(options)).size).toBeLessThanOrEqual(5);
  });

  it('makes the first term the most popular under a Zipf distribution', () => {
    const counts = new Map<string, number>();
    for (const term of buildWorkload(options)) counts.set(term, (counts.get(term) ?? 0) + 1);
    const mostPopular = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];

    expect(mostPopular).toBe('tolkien');
  });

  it('spreads requests evenly under a uniform distribution', () => {
    const terms = buildWorkload({ ...options, requests: 5_000, distribution: 'uniform' });
    const counts = [...new Set(terms)].map((term) => terms.filter((value) => value === term).length);

    expect(Math.min(...counts)).toBeGreaterThan(850);
  });
});
