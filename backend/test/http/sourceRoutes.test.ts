import Fastify, { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { registerSourceRoutes } from '../../src/http/sourceRoutes';
import { EventHistoryCacheObserver } from '../../src/proxy/events/EventHistoryCacheObserver';
import { StatsCacheObserver } from '../../src/proxy/events/StatsCacheObserver';
import { SourceRegistry } from '../../src/sources/SourceRegistry';
import { SettingsChange } from '../../src/history/HistoryRecords';
import { createSource } from '../../src/sources/createSource';
import { CountingFetcher, FakeClock } from '../fakes';

describe('source routes', () => {
  let app: FastifyInstance;
  let stats: StatsCacheObserver;
  let recorded: SettingsChange[];
  const source = () => createSource(
    {
      name: 'openlibrary',
      label: 'Open Library',
      description: 'test',
      realFetcher: new CountingFetcher(),
      cache: { ttlMs: 10_000, maxEntries: 10 },
      rateLimit: { requestsPerSecond: 3, burst: 5 },
    },
    { clock: new FakeClock(), observers: [stats] }
  );

  beforeEach(async () => {
    stats = new StatsCacheObserver();
    recorded = [];
    const registry = new SourceRegistry();
    const openLibrary = source();
    registry.register(openLibrary);
    await openLibrary.fetcher.fetch({ search: 'tolkien' });
    await openLibrary.fetcher.fetch({ search: 'tolkien' });

    app = Fastify();
    registerSourceRoutes(app, {
      registry,
      stats,
      history: new EventHistoryCacheObserver(),
      recordSettingsChanges: async (changes) => {
        recorded.push(...changes);
      },
    });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('describes every source with settings, stats and chain layers', async () => {
    const [described] = (await app.inject({ method: 'GET', url: '/sources' })).json();

    expect(described).toMatchObject({
      name: 'openlibrary',
      settings: { ttlMs: 10_000, maxEntries: 10, evictionPolicy: 'lru', latencyMs: null, requestsPerSecond: 3, burst: 5 },
      stats: { requests: 2, hitRatio: 0.5 },
      entries: 1,
    });
    expect(described.layers[1]).toBe('CacheProxy');
  });

  it('updates settings, clamps them and switches the eviction policy', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/sources/openlibrary/settings',
      payload: { ttlMs: 5, evictionPolicy: 'lfu', staleWhileRevalidateMs: 20_000, burst: 9 },
    });

    expect(response.json()).toMatchObject({ ttlMs: 1_000, evictionPolicy: 'lfu', staleWhileRevalidateMs: 20_000, burst: 9 });
    expect(recorded.map((change) => [change.field, change.oldValue, change.newValue])).toEqual([
      ['ttlMs', '10000', '1000'],
      ['staleWhileRevalidateMs', '0', '20000'],
      ['evictionPolicy', 'lru', 'lfu'],
      ['burst', '5', '9'],
    ]);
  });

  it('rejects unknown eviction policies', async () => {
    const response = await app.inject({ method: 'PUT', url: '/sources/openlibrary/settings', payload: { evictionPolicy: 'random' } });

    expect(response.statusCode).toBe(400);
  });

  it('returns 404 for an unknown source', async () => {
    expect((await app.inject({ method: 'GET', url: '/sources/nope' })).statusCode).toBe(404);
  });

  it('clears the cache and resets statistics', async () => {
    await app.inject({ method: 'DELETE', url: '/sources/openlibrary/cache' });
    await app.inject({ method: 'DELETE', url: '/sources/openlibrary/stats' });
    const described = (await app.inject({ method: 'GET', url: '/sources/openlibrary' })).json();

    expect(described.entries).toBe(0);
    expect(described.stats.requests).toBe(0);
    expect(described.edge.calls).toBe(0);
  });
});
