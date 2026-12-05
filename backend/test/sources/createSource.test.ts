import { describe, expect, it } from 'vitest';
import { RateLimitExceededError } from '../../src/proxy/rate-limit/RateLimitExceededError';
import { createSource } from '../../src/sources/createSource';
import { CountingFetcher, FakeClock, RecordingObserver } from '../fakes';

function buildChain(requestsPerSecond = 1, burst = 1) {
  const fetcher = new CountingFetcher();
  const observer = new RecordingObserver();
  const source = createSource(
    {
      name: 'openlibrary',
      label: 'Open Library',
      description: 'test',
      realFetcher: fetcher,
      cache: { ttlMs: 10_000 },
      rateLimit: { requestsPerSecond, burst },
    },
    { clock: new FakeClock(), observers: [observer] }
  );
  return { fetcher, observer, source };
}

describe('createSource proxy chain', () => {
  it('lists the layers from the outside in', () => {
    expect(buildChain().source.layers).toEqual([
      'MetricsProxy (edge)',
      'CacheProxy',
      'RateLimitProxy',
      'MetricsProxy (origin)',
      'CountingFetcher',
    ]);
  });

  it('serves repeated queries from the cache without spending rate-limit tokens', async () => {
    const { fetcher, source } = buildChain(1, 1);
    for (let i = 0; i < 5; i++) await source.fetcher.fetch({ search: 'tolkien' });

    expect(fetcher.calls).toBe(1);
    expect(source.edgeMetrics.snapshot().calls).toBe(5);
    expect(source.originMetrics.snapshot().calls).toBe(1);
  });

  it('throttles distinct misses and never caches the rejection', async () => {
    const { fetcher, observer, source } = buildChain(1, 1);
    await source.fetcher.fetch({ search: 'tolkien' });

    await expect(source.fetcher.fetch({ search: 'orwell' })).rejects.toBeInstanceOf(RateLimitExceededError);
    expect(observer.count('THROTTLED')).toBe(1);
    expect(observer.count('ERROR')).toBe(1);
    expect(source.cache.describeEntries().map((entry) => entry.key)).toEqual(['openlibrary:search=tolkien']);
    expect(fetcher.calls).toBe(1);
  });
});
