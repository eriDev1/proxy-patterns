import Fastify, { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BookCatalogFetcher } from '../../src/catalog/BookCatalogFetcher';
import { BookPage, BookQuery } from '../../src/catalog/BookQuery';
import { CatalogEditor } from '../../src/catalog/CatalogEditor';
import { SimulatedLatency } from '../../src/catalog/SimulatedLatency';
import { registerBookRoutes } from '../../src/http/bookRoutes';
import { CacheProxy } from '../../src/proxy/CacheProxy';
import { CacheSettings } from '../../src/proxy/CacheSettings';
import { InMemoryCacheStore } from '../../src/proxy/store/InMemoryCacheStore';
import { LruPolicy } from '../../src/proxy/eviction/LruPolicy';
import { FakeClock, InMemoryBookRepository } from '../fakes';

describe('book routes behind the CacheProxy', () => {
  let app: FastifyInstance;
  let repository: InMemoryBookRepository;

  beforeEach(async () => {
    repository = new InMemoryBookRepository();
    await repository.create({ title: 'Dune', author: 'Frank Herbert', isbn: '9780441013593' });

    const settings = new CacheSettings();
    const latency = new SimulatedLatency(0);
    const catalog = new CacheProxy<BookQuery, BookPage>({
      namespace: 'books',
      realFetcher: new BookCatalogFetcher(repository, latency),
      store: new InMemoryCacheStore(settings, new LruPolicy()),
      settings,
      clock: new FakeClock(),
      observers: [],
    });

    app = Fastify();
    registerBookRoutes(app, { catalog, editor: new CatalogEditor(repository, catalog) });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('serves the same response from the cache without touching the repository', async () => {
    const first = await app.inject({ method: 'GET', url: '/books?search=dune' });
    const second = await app.inject({ method: 'GET', url: '/books?search=%20dune%20' });

    expect(second.json()).toEqual(first.json());
    expect(repository.findPageCalls).toBe(1);
  });

  it('shows a new book immediately after it is added', async () => {
    await app.inject({ method: 'GET', url: '/books' });
    await app.inject({
      method: 'POST',
      url: '/books',
      payload: { title: 'Emma', author: 'Jane Austen', isbn: '9780141439587' },
    });
    const after = await app.inject({ method: 'GET', url: '/books' });

    expect(after.json<BookPage>().total).toBe(2);
  });

  it('rejects an invalid book with 400', async () => {
    const response = await app.inject({ method: 'POST', url: '/books', payload: { title: '' } });

    expect(response.statusCode).toBe(400);
  });
});
