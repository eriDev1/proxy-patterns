import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { BookDetailsFetcher } from '../../src/modules/catalog/BookDetailsFetcher';
import { CatalogSearchFetcher } from '../../src/modules/catalog/CatalogSearchFetcher';
import { catalogRoutes } from '../../src/modules/catalog/catalog.routes';
import { InMemoryBooks, testContext } from '../fakes';

async function setup() {
  const repository = new InMemoryBooks();
  const info = (name: string) => ({ name, label: name, description: '' });
  const { context } = testContext('catalog');
  const search = new ProxyChain(info('catalog'), new CatalogSearchFetcher(repository), context)
    .delay(1_500)
    .cache({ ttlMs: 60_000 })
    .build();
  const books = new ProxyChain(info('book'), new BookDetailsFetcher(repository), context)
    .cache({ ttlMs: 60_000 })
    .build();
  const server = Fastify();
  await server.register(catalogRoutes, { prefix: '/catalog', search: search.fetcher, books: books.fetcher });
  return { server, repository };
}

describe('catalog routes', () => {
  it('searches the Supabase catalogue through the cache', async () => {
    const { server, repository } = await setup();
    const first = await server.inject('/catalog/search?q=Dune');
    const second = await server.inject('/catalog/search?q=dune');

    expect(first.json()).toEqual(second.json());
    expect(first.json().items.map((book: { title: string }) => book.title)).toEqual(['Dune']);
    expect(repository.searches).toBe(1);
  });

  it('answers 404 for a book outside the catalogue and 400 for an invalid id', async () => {
    const { server } = await setup();

    expect((await server.inject('/catalog/books/OL27482W')).json()).toMatchObject({ title: 'The Hobbit' });
    expect((await server.inject('/catalog/books/OL1W')).statusCode).toBe(404);
    expect((await server.inject('/catalog/books/abc')).statusCode).toBe(400);
  });
});
