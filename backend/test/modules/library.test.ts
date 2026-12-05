import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { LibraryFetcher } from '../../src/modules/library/LibraryFetcher';
import { LibraryService } from '../../src/modules/library/LibraryService';
import { libraryRoutes } from '../../src/modules/library/library.routes';
import { InMemoryLibrary, testContext } from '../fakes';

const hobbit = { workId: 'OL27482W' };

function setup() {
  const { context } = testContext('library');
  const repository = new InMemoryLibrary();
  const library = new ProxyChain(
    { name: 'library', label: 'Library', description: '' },
    new LibraryFetcher(repository),
    context
  )
    .delay(1_500)
    .cache({ ttlMs: 30_000 })
    .build();
  const service = new LibraryService(repository, library);
  return { repository, service };
}

describe('LibraryService', () => {
  it('reads through the cache and invalidates it after a write', async () => {
    const { service, repository } = setup();
    await service.list({});
    await service.list({});
    await service.add(hobbit.workId);
    const books = await service.list({});

    expect(repository.listCalls).toBe(2);
    expect(books.map((book) => book.title)).toEqual(['The Hobbit']);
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
    const notInCatalogue = await server.inject({ method: 'POST', url: '/library', payload: { workId: 'OL1W' } });
    expect(notInCatalogue.statusCode).toBe(404);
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
