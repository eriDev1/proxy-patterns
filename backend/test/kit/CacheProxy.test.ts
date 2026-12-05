import { beforeEach, describe, expect, it } from 'vitest';
import { CacheProxy } from '../../src/kit/proxies/CacheProxy';
import { CountingFetcher, SearchQuery, SearchResult, testContext, tick } from '../fakes';

describe('CacheProxy', () => {
  let setup: ReturnType<typeof testContext>;
  let fetcher: CountingFetcher;
  let proxy: CacheProxy<SearchQuery, SearchResult>;

  beforeEach(() => {
    setup = testContext();
    fetcher = new CountingFetcher();
    proxy = new CacheProxy(
      fetcher,
      setup.context,
      { ttlMs: 5_000, staleWhileRevalidateMs: 0, maxEntries: 2, evictionPolicy: 'lru' },
      'cache'
    );
  });

  it('returns exactly what the real fetcher returns', async () => {
    expect(await proxy.fetch({ search: 'tolkien' })).toEqual(await new CountingFetcher().fetch({ search: 'tolkien' }));
  });

  it('calls the real fetcher on a miss and serves the cache on the next call', async () => {
    await proxy.fetch({ search: 'tolkien' });
    const second = await proxy.fetch({ search: 'tolkien' });

    expect(fetcher.calls).toBe(1);
    expect(second.call).toBe(1);
    expect(setup.types()).toEqual(['MISS', 'STORE', 'HIT']);
  });

  it('expires entries once the TTL has passed', async () => {
    await proxy.fetch({ search: 'tolkien' });
    setup.clock.advance(5_000);

    expect((await proxy.fetch({ search: 'tolkien' })).call).toBe(2);
    expect(setup.count('EXPIRED')).toBe(1);
  });

  it('shares one in-flight request between concurrent callers', async () => {
    fetcher.hold();
    const burst = Array.from({ length: 10 }, () => proxy.fetch({ search: 'tolkien' }));
    fetcher.open();
    const results = await Promise.all(burst);

    expect(fetcher.calls).toBe(1);
    expect(setup.count('COALESCED')).toBe(9);
    expect(new Set(results.map((result) => result.call))).toEqual(new Set([1]));
  });

  it('does not store a response that started before an invalidation', async () => {
    fetcher.hold();
    const pending = proxy.fetch({ search: 'tolkien' });
    proxy.invalidate();
    fetcher.open();
    await pending;

    expect(proxy.entries()).toHaveLength(0);
    expect(setup.count('INVALIDATE')).toBe(1);
  });

  it('invalidates only the entries that match a partial query', async () => {
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'b' });
    proxy.invalidate({ search: 'a' });

    expect(proxy.entries().map((entry) => entry.key)).toEqual(['books:search=b']);
    expect(setup.keys('INVALIDATE')).toEqual(['books:search=a']);
  });

  it('prefetches entries that were used and are about to expire', async () => {
    await proxy.fetch({ search: 'used' });
    await proxy.fetch({ search: 'used' });
    await proxy.fetch({ search: 'unused' });
    setup.clock.advance(4_000);

    expect(proxy.refreshExpiring(2_000, 1)).toBe(1);
    await tick();
    setup.clock.advance(2_000);

    expect((await proxy.fetch({ search: 'used' })).call).toBe(3);
    expect(setup.keys('PREFETCH')).toEqual(['books:search=used']);
    expect(setup.count('HIT')).toBe(2);
  });

  it('writes a value through to the cache and ignores an older in-flight load', async () => {
    fetcher.hold();
    const pending = proxy.fetch({ search: 'tolkien' });
    proxy.put({ search: 'tolkien' }, { search: 'tolkien', call: 99 });
    fetcher.open();
    await pending;

    expect((await proxy.fetch({ search: 'tolkien' })).call).toBe(99);
    expect(setup.count('HIT')).toBe(1);
  });

  it('propagates errors without caching them', async () => {
    fetcher.failNext = true;

    await expect(proxy.fetch({ search: 'tolkien' })).rejects.toThrow('origin unavailable');
    expect((await proxy.fetch({ search: 'tolkien' })).call).toBe(2);
  });

  it('serves a stale value at once and refreshes it in the background', async () => {
    proxy.configure({ ttlMs: 1_000, staleWhileRevalidateMs: 5_000 });
    await proxy.fetch({ search: 'tolkien' });
    setup.clock.advance(2_000);

    const stale = await proxy.fetch({ search: 'tolkien' });
    await tick();
    const refreshed = await proxy.fetch({ search: 'tolkien' });

    expect([stale.call, refreshed.call]).toEqual([1, 2]);
    expect(setup.types()).toEqual(['MISS', 'STORE', 'STALE', 'REFRESH', 'STORE', 'HIT']);
  });

  it('evicts with the configured policy and switches policy at runtime', async () => {
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'b' });
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'c' });
    proxy.configure({ evictionPolicy: 'fifo', maxEntries: 1 });

    expect(setup.keys('EVICT')).toEqual(['books:search=b', 'books:search=a']);
    expect(proxy.entries().map((entry) => entry.key)).toEqual(['books:search=c']);
  });

  it('describes its settings and statistics', async () => {
    await proxy.fetch({ search: 'tolkien' });
    await proxy.fetch({ search: 'tolkien' });
    proxy.configure({ ttlMs: 999_999_999, evictionPolicy: 'random' });
    const description = proxy.describe();

    expect(description.kind).toBe('CacheProxy');
    expect(description.stats).toMatchObject({ requests: 2, hits: 1, misses: 1, hitRatio: 0.5, entries: 1 });
    expect(description.settings.find((setting) => setting.key === 'ttlMs')?.value).toBe(3_600_000);
    expect(description.settings.find((setting) => setting.key === 'evictionPolicy')?.value).toBe('lru');
  });
});
