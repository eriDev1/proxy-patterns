import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { RateLimitError } from '../../src/kit/RateLimitError';
import { LibraryFetcher } from '../../src/modules/library/LibraryFetcher';
import { LibraryService } from '../../src/modules/library/LibraryService';
import { libraryRoutes } from '../../src/modules/library/library.routes';
import { WorkDetails, WorkQuery } from '../../src/modules/openlibrary/types';
import { InMemoryLibrary, testContext } from '../fakes';

const hobbit = { workId: 'OL27482W', title: 'The Hobbit', authors: ['J.R.R. Tolkien'] };

function setup(
  works: (query: WorkQuery) => Promise<WorkDetails> = async ({ workId }) => ({
    workId,
    title: 'The Hobbit',
    authors: ['J.R.R. Tolkien'],
    subjects: [],
  })
) {
  const { context, clock } = testContext('library');
  const repository = new InMemoryLibrary();
  const library = new ProxyChain(
    { name: 'library', label: 'Library', description: '' },
    new LibraryFetcher(repository),
    context
  )
    .delay(1_500)
    .cache({ ttlMs: 30_000 })
    .build();
  const service = new LibraryService(repository, library, { fetch: works }, clock);
  return { repository, service, clock };
}

describe('LibraryService', () => {
  it('reads through the cache and invalidates it after a write', async () => {
    const { service, repository } = setup();
    await service.list({});
    await service.list({});
    await service.add(hobbit);
    const books = await service.list({});

    expect(repository.listCalls).toBe(2);
    expect(books.map((book) => book.title)).toEqual(['The Hobbit']);
  });

  it('syncs saved books from Open Library and reports what changed', async () => {
    const { service, repository } = setup(async ({ workId }) =>
      workId === 'OL1W'
        ? Promise.reject(new Error('gone'))
        : {
            workId,
            title: 'The Hobbit',
            authors: ['J.R.R. Tolkien'],
            subjects: ['Fantasy'],
            description: 'There and back again',
          }
    );
    await service.add(hobbit);
    await service.add({ workId: 'OL1W', title: 'Lost', authors: [] });

    expect(await service.sync()).toEqual({ updated: 1, unchanged: 0, failed: 1 });
    expect(repository.books[0]).toMatchObject({
      description: 'There and back again',
      subjects: ['Fantasy'],
      syncedAt: expect.any(String),
    });
    expect(await service.sync()).toEqual({ updated: 0, unchanged: 1, failed: 1 });
  });

  it('waits and retries when the works chain is rate limited', async () => {
    let calls = 0;
    const { service, clock } = setup(async ({ workId }) => {
      calls += 1;
      if (calls === 1) throw new RateLimitError('works', 300);
      return { workId, title: 'The Hobbit', authors: ['J.R.R. Tolkien'], subjects: [] };
    });
    await service.add(hobbit);

    expect(await service.sync()).toEqual({ updated: 0, unchanged: 1, failed: 0 });
    expect(clock.slept).toContain(300);
  });

  it('runs one sync at a time', async () => {
    const { service } = setup();
    await service.add(hobbit);

    const [first, second] = [service.sync(), service.sync()];
    expect(first).toBe(second);
    await first;
  });
});

describe('library routes', () => {
  async function app() {
    const server = Fastify();
    await server.register(libraryRoutes, { prefix: '/library', service: setup().service });
    return server;
  }

  it('adds a book once and rejects a duplicate with 409', async () => {
    const server = await app();
    const first = await server.inject({ method: 'POST', url: '/library', payload: hobbit });
    const second = await server.inject({ method: 'POST', url: '/library', payload: hobbit });

    expect([first.statusCode, second.statusCode]).toEqual([201, 409]);
  });

  it('validates input and answers 404 for an unknown book', async () => {
    const server = await app();
    const invalid = await server.inject({ method: 'POST', url: '/library', payload: { ...hobbit, workId: 'abc' } });
    const badRating = await server.inject({
      method: 'PATCH',
      url: '/library/00000000-0000-4000-8000-000000000000',
      payload: { rating: 9 },
    });
    const missing = await server.inject({ method: 'DELETE', url: '/library/00000000-0000-4000-8000-000000000009' });

    expect([invalid.statusCode, badRating.statusCode, missing.statusCode]).toEqual([400, 400, 404]);
  });

  it('updates status and rating, then removes the book', async () => {
    const server = await app();
    const { id } = (await server.inject({ method: 'POST', url: '/library', payload: hobbit })).json();
    const updated = await server.inject({
      method: 'PATCH',
      url: `/library/${id}`,
      payload: { status: 'done', rating: 5 },
    });
    const removed = await server.inject({ method: 'DELETE', url: `/library/${id}` });

    expect(updated.json()).toMatchObject({ status: 'done', rating: 5 });
    expect(removed.statusCode).toBe(204);
  });
});
