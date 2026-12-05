import { beforeEach, describe, expect, it } from 'vitest';
import { CacheProxy } from '../../src/proxy/CacheProxy';
import { CacheSettings } from '../../src/proxy/CacheSettings';
import { LruPolicy } from '../../src/proxy/eviction/LruPolicy';
import { InMemoryCacheStore } from '../../src/proxy/store/InMemoryCacheStore';
import { CountingFetcher, FakeClock, RecordingObserver, SearchQuery, SearchResult } from '../fakes';

describe('CacheProxy stale-while-revalidate', () => {
  let clock: FakeClock;
  let fetcher: CountingFetcher;
  let observer: RecordingObserver;
  let proxy: CacheProxy<SearchQuery, SearchResult>;

  beforeEach(() => {
    clock = new FakeClock();
    fetcher = new CountingFetcher();
    observer = new RecordingObserver();
    const settings = new CacheSettings({ ttlMs: 1_000, staleWhileRevalidateMs: 5_000 });
    proxy = new CacheProxy({
      namespace: 'books',
      realFetcher: fetcher,
      store: new InMemoryCacheStore<SearchResult>(settings, new LruPolicy()),
      settings,
      clock,
      observers: [observer],
    });
  });

  it('serves the stale value immediately and refreshes it in the background', async () => {
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(2_000);
    fetcher.hold();

    const stale = await proxy.fetch({ search: 'tolkien' });
    fetcher.open();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const refreshed = await proxy.fetch({ search: 'tolkien' });

    expect(stale.call).toBe(1);
    expect(refreshed.call).toBe(2);
    expect(observer.types()).toEqual(['MISS', 'STORE', 'STALE', 'REFRESH', 'STORE', 'HIT']);
  });

  it('starts only one background refresh for concurrent stale reads', async () => {
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(2_000);
    fetcher.hold();

    await Promise.all([proxy.fetch({ search: 'tolkien' }), proxy.fetch({ search: 'tolkien' })]);
    fetcher.open();

    expect(fetcher.calls).toBe(2);
    expect(observer.count('REFRESH')).toBe(1);
  });

  it('treats an entry past the stale window as expired', async () => {
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(6_000);
    const result = await proxy.fetch({ search: 'tolkien' });

    expect(result.call).toBe(2);
    expect(observer.count('EXPIRED')).toBe(1);
  });

  it('keeps serving the stale value when the background refresh fails', async () => {
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(2_000);
    fetcher.failNext = true;

    const stale = await proxy.fetch({ search: 'tolkien' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const again = await proxy.fetch({ search: 'tolkien' });

    expect(stale.call).toBe(1);
    expect(again.call).toBe(1);
    expect(observer.count('ERROR')).toBe(1);
  });

  it('reports fresh and stale entries separately', async () => {
    await proxy.fetch({ search: 'tolkien' });
    clock.advance(500);
    await proxy.fetch({ search: 'orwell' });
    clock.advance(700);

    const statuses = proxy.describeEntries().map((entry) => [entry.key, entry.status]);
    expect(statuses).toEqual([
      ['books:search=tolkien', 'stale'],
      ['books:search=orwell', 'fresh'],
    ]);
  });
});
