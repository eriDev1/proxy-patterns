import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { BookmarkFetcher } from '../../src/modules/bookmarks/BookmarkFetcher';
import { BookmarkService } from '../../src/modules/bookmarks/BookmarkService';
import { bookmarkRoutes } from '../../src/modules/bookmarks/bookmarks.routes';
import { InMemoryBookmarks, testContext } from '../fakes';

function setup() {
  const { context, types } = testContext('bookmarks');
  const repository = new InMemoryBookmarks();
  const chain = new ProxyChain(
    { name: 'bookmarks', label: '', description: '' },
    new BookmarkFetcher(repository),
    context
  )
    .delay(1_500)
    .cache({ ttlMs: 60_000 })
    .requireOwner('userId')
    .build();
  return { repository, service: new BookmarkService(repository, chain), types };
}

describe('BookmarkService', () => {
  it('keeps each user’s bookmarks private and cached after a write', async () => {
    const { service, repository, types } = setup();
    await service.add('ana', { workId: 'OL27482W', page: 12, note: 'Riddles in the dark' });
    const ana = await service.list('ana');
    const ben = await service.list('ben');

    expect(ana.map((mark) => [mark.page, mark.note])).toEqual([[12, 'Riddles in the dark']]);
    expect(ben).toEqual([]);
    expect(repository.listCalls).toBe(2);
    expect(types().filter((type) => type === 'HIT')).toHaveLength(1);
  });
});

describe('bookmark routes', () => {
  async function app() {
    const server = Fastify();
    server.addHook('preHandler', async (request) => {
      request.user = { id: 'ana', email: 'ana@test.dev' };
    });
    await server.register(bookmarkRoutes, { prefix: '/bookmarks', service: setup().service });
    return server;
  }

  it('creates, validates and deletes', async () => {
    const server = await app();
    const created = await server.inject({
      method: 'POST',
      url: '/bookmarks',
      payload: { workId: 'OL27482W', page: 3 },
    });
    const badPage = await server.inject({
      method: 'POST',
      url: '/bookmarks',
      payload: { workId: 'OL27482W', page: 0 },
    });
    const unknown = await server.inject({ method: 'POST', url: '/bookmarks', payload: { workId: 'OL1W', page: 1 } });
    const removed = await server.inject({ method: 'DELETE', url: `/bookmarks/${created.json().id}` });
    const again = await server.inject({ method: 'DELETE', url: `/bookmarks/${created.json().id}` });

    expect(created.json()).toMatchObject({ page: 3, note: '' });
    expect([created.statusCode, badPage.statusCode, unknown.statusCode]).toEqual([201, 400, 404]);
    expect([removed.statusCode, again.statusCode]).toEqual([204, 404]);
  });
});
