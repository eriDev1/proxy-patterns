import { describe, expect, it } from 'vitest';
import { RateLimitError } from '../../src/kit/RateLimitError';
import { buildCacheKey } from '../../src/kit/cache/cacheKey';
import { LfuPolicy } from '../../src/kit/cache/LfuPolicy';
import { LatencyProxy } from '../../src/kit/proxies/LatencyProxy';
import { MetricsProxy } from '../../src/kit/proxies/MetricsProxy';
import { RateLimitProxy } from '../../src/kit/proxies/RateLimitProxy';
import { CountingFetcher, testContext } from '../fakes';

describe('cache key', () => {
  it('is stable regardless of parameter order and ignores empty values', () => {
    expect(buildCacheKey('books', { search: 'x', page: 1, author: '' })).toBe(
      buildCacheKey('books', { page: 1, search: 'x' })
    );
  });
});

describe('LfuPolicy', () => {
  it('evicts the least used key and the oldest on a tie', () => {
    const policy = new LfuPolicy();
    ['a', 'b', 'c'].forEach((key) => policy.recordInsert(key));
    policy.recordAccess('a');
    policy.recordAccess('c');

    expect(policy.selectVictim()).toBe('b');
  });
});

describe('LatencyProxy', () => {
  it('sleeps for the configured delay before calling the origin', async () => {
    const { context, clock } = testContext();
    const proxy = new LatencyProxy(new CountingFetcher(), context, { delayMs: 1_500 }, 'slow origin');
    await proxy.fetch({ search: 'x' });
    proxy.configure({ delayMs: 50_000 });
    await proxy.fetch({ search: 'x' });

    expect(clock.slept).toEqual([1_500, 10_000]);
  });
});

describe('RateLimitProxy', () => {
  it('allows a burst, throttles with 429 and refills over time', async () => {
    const setup = testContext();
    const fetcher = new CountingFetcher();
    const proxy = new RateLimitProxy(fetcher, setup.context, { requestsPerSecond: 2, burst: 2 }, 'protection');
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'b' });
    const rejected = await proxy.fetch({ search: 'c' }).catch((error: unknown) => error);
    setup.clock.advance(500);
    await proxy.fetch({ search: 'c' });

    expect(rejected).toBeInstanceOf(RateLimitError);
    expect(rejected).toMatchObject({ statusCode: 429, retryAfterMs: 500 });
    expect(fetcher.calls).toBe(3);
    expect(proxy.describe().stats).toMatchObject({ throttled: 1, tokens: 0 });
  });
});

describe('MetricsProxy', () => {
  it('records calls, failures and percentiles', async () => {
    const { context, clock } = testContext();
    const fetcher = new CountingFetcher();
    const timed = {
      fetch: async () => {
        clock.advance(100);
        return fetcher.fetch({ search: 'x' });
      },
    };
    const proxy = new MetricsProxy(timed, context, {}, 'edge');
    for (let index = 0; index < 4; index++) await proxy.fetch({ search: 'x' });
    fetcher.failNext = true;
    await proxy.fetch({ search: 'x' }).catch(() => undefined);

    expect(proxy.describe().stats).toMatchObject({ calls: 5, failures: 1, p50Ms: 100, avgMs: 100 });
  });
});
