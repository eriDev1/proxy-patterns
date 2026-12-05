import { beforeEach, describe, expect, it } from 'vitest';
import { CacheProxy } from '../src/cache/CacheProxy';
import { CacheSettings } from '../src/cache/CacheSettings';
import { InMemoryCacheStore } from '../src/cache/InMemoryCacheStore';
import { QueryKeyStrategy } from '../src/cache/QueryKeyStrategy';
import { CountingFetcher, FakeClock, RecordingObserver, SearchQuery, SearchResult } from './fakes';

describe('CacheProxy', () => {
  let clock: FakeClock;
  let fetcher: CountingFetcher;
  let observer: RecordingObserver;
  let settings: CacheSettings;
  let proxy: CacheProxy<SearchQuery, SearchResult>;

  beforeEach(() => {
    clock = new FakeClock();
    fetcher = new CountingFetcher();
    observer = new RecordingObserver();
    settings = new CacheSettings({ ttlMs: 5_000, latencyMs: 0, maxEntries: 2 });
    proxy = new CacheProxy({
      source: 'books',
      realFetcher: fetcher,
      store: new InMemoryCacheStore<SearchResult>(settings),
      keyStrategy: new QueryKeyStrategy<SearchQuery>('books'),
      settings,
      clock,
      observer,
    });
  });

  it('returns exactly what the real fetcher returns', async () => {
    const direct = await new CountingFetcher().fetch({ search: 'tolkien' });
    const proxied = await proxy.fetch({ search: 'tolkien' });

    expect(proxied).toEqual(direct);
  });

  it('calls the real fetcher on a miss and serves the cache on the next call', async () => {
    await proxy.fetch({ search: 'tolkien' });
    const second = await proxy.fetch({ search: 'tolkien' });

    expect(fetcher.calls).toBe(1);
    expect(second.call).toBe(1);
    expect(observer.types()).toEqual(['MISS', 'STORE', 'HIT']);
  });

  it('keeps separate entries for different query keys', async () => {
    await proxy.fetch({ search: 'tolkien' });
    await proxy.fetch({ search: 'orwell' });

    expect(fetcher.calls).toBe(2);
  });

  it('expires entries once the TTL has passed', async () => {
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(5_000);
    const refreshed = await proxy.fetch({ search: 'tolkien' });

    expect(fetcher.calls).toBe(2);
    expect(refreshed.call).toBe(2);
    expect(observer.count('EXPIRED')).toBe(1);
  });

  it('shares a single in-flight request between concurrent callers', async () => {
    fetcher.hold();
    const burst = Array.from({ length: 10 }, () => proxy.fetch({ search: 'tolkien' }));
    fetcher.open();
    const results = await Promise.all(burst);

    expect(fetcher.calls).toBe(1);
    expect(observer.count('MISS')).toBe(1);
    expect(observer.count('COALESCED')).toBe(9);
    expect(new Set(results.map((result) => result.call))).toEqual(new Set([1]));
  });

  it('drops every entry when invalidated', async () => {
    await proxy.fetch({ search: 'tolkien' });
    proxy.invalidate();
    await proxy.fetch({ search: 'tolkien' });

    expect(fetcher.calls).toBe(2);
    expect(observer.count('INVALIDATE')).toBe(1);
  });

  it('does not store a response that started before an invalidation', async () => {
    fetcher.hold();
    const stale = proxy.fetch({ search: 'tolkien' });
    proxy.invalidate();
    fetcher.open();
    await stale;

    expect(proxy.describeEntries()).toHaveLength(0);
  });

  it('evicts the least recently used entry when the store is full', async () => {
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'b' });
    await proxy.fetch({ search: 'a' });
    await proxy.fetch({ search: 'c' });

    const keys = proxy.describeEntries().map((entry) => entry.key);
    expect(keys).toEqual(['books:search=a', 'books:search=c']);
    expect(observer.events.find((event) => event.type === 'EVICT')?.key).toBe('books:search=b');
  });

  it('propagates errors without caching them', async () => {
    fetcher.failNext = true;

    await expect(proxy.fetch({ search: 'tolkien' })).rejects.toThrow('origin unavailable');
    const recovered = await proxy.fetch({ search: 'tolkien' });

    expect(recovered.call).toBe(2);
    expect(observer.count('STORE')).toBe(1);
  });

  it('applies a TTL change to entries stored afterwards', async () => {
    settings.update({ ttlMs: 1_000 });
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(1_000);
    await proxy.fetch({ search: 'tolkien' });

    expect(fetcher.calls).toBe(2);
  });
});
