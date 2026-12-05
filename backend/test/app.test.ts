import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { ProxyChain } from '../src/kit/ProxyChain';
import { EventBus } from '../src/kit/events/EventBus';
import { Notifier } from '../src/kit/events/Notifier';
import { AuthGateway } from '../src/modules/auth/AuthGateway';
import { AuthService } from '../src/modules/auth/AuthService';
import { AuthUser, Session } from '../src/modules/auth/types';
import { BenchmarkService } from '../src/modules/benchmark/BenchmarkService';
import { BookmarkFetcher } from '../src/modules/bookmarks/BookmarkFetcher';
import { BookmarkService } from '../src/modules/bookmarks/BookmarkService';
import { BookDetailsFetcher } from '../src/modules/catalog/BookDetailsFetcher';
import { CatalogSearchFetcher } from '../src/modules/catalog/CatalogSearchFetcher';
import { LibraryFetcher } from '../src/modules/library/LibraryFetcher';
import { LibraryService } from '../src/modules/library/LibraryService';
import { ReaderService } from '../src/modules/reader/ReaderService';
import { ReminderService } from '../src/modules/reminders/ReminderService';
import { ReminderNotification } from '../src/modules/reminders/types';
import { SourcesService } from '../src/modules/sources/SourcesService';
import { HttpError } from '../src/shared/HttpError';
import {
  FakeClock,
  InMemoryBookmarks,
  InMemoryBooks,
  InMemoryHistory,
  InMemoryLibrary,
  InMemoryReminders,
} from './fakes';

const TOKEN = 'valid-token';
const ID = '00000000-0000-4000-8000-000000000000';

class FakeGateway implements AuthGateway {
  async signIn(): Promise<Session> {
    throw new HttpError(401, 'wrong');
  }

  async refresh(): Promise<Session> {
    throw new HttpError(401, 'ended');
  }

  async signOut(): Promise<void> {}

  async verify(token: string): Promise<AuthUser | undefined> {
    return token === TOKEN ? { id: 'ana', email: 'ana@test.dev' } : undefined;
  }
}

async function app() {
  const clock = new FakeClock();
  const events = new EventBus();
  const infrastructure = { clock, events };
  const books = new InMemoryBooks();
  const info = (name: string) => ({ name, label: name, description: '' });
  const catalog = new ProxyChain(info('catalog'), new CatalogSearchFetcher(books), infrastructure)
    .cache({ ttlMs: 1 })
    .build();
  const details = new ProxyChain(info('book'), new BookDetailsFetcher(books), infrastructure)
    .cache({ ttlMs: 1 })
    .build();
  const libraryRepository = new InMemoryLibrary(books);
  const library = new LibraryService(
    libraryRepository,
    new ProxyChain(info('library'), new LibraryFetcher(libraryRepository), infrastructure)
      .cache({ ttlMs: 1 })
      .requireOwner('userId')
      .build()
  );
  const bookmarkRepository = new InMemoryBookmarks();
  const history = new InMemoryHistory();
  return buildApp({
    auth: new AuthService(new FakeGateway()),
    bus: events,
    search: catalog.fetcher,
    books: details.fetcher,
    library,
    reader: new ReaderService(details.fetcher, { fetch: async () => ['page'] }, library),
    bookmarks: new BookmarkService(
      bookmarkRepository,
      new ProxyChain(info('bookmarks'), new BookmarkFetcher(bookmarkRepository), infrastructure)
        .cache({ ttlMs: 1 })
        .requireOwner('userId')
        .build()
    ),
    reminders: new ReminderService(new InMemoryReminders(), clock),
    notifier: new Notifier<ReminderNotification>(),
    sources: new SourcesService([catalog], async () => undefined, {
      status: () => ({ intervalMs: 1, aheadMs: 1, minHits: 1, runs: 0, prefetched: 0 }),
    }),
    benchmark: new BenchmarkService(catalog, async () => undefined, clock),
    history,
    corsOrigin: 'http://localhost:3000',
  });
}

const PROTECTED: [string, string][] = [
  ['GET', '/auth/me'],
  ['GET', '/catalog/search?q=dune'],
  ['GET', '/catalog/books/OL27482W'],
  ['GET', '/library'],
  ['POST', '/library'],
  ['PATCH', `/library/${ID}`],
  ['DELETE', `/library/${ID}`],
  ['GET', '/reader/OL27482W/pages/1'],
  ['GET', '/bookmarks'],
  ['POST', '/bookmarks'],
  ['DELETE', `/bookmarks/${ID}`],
  ['GET', '/reminders'],
  ['POST', '/reminders'],
  ['DELETE', `/reminders/${ID}`],
  ['GET', '/sources'],
  ['GET', '/sources/warmer'],
  ['GET', '/sources/catalog'],
  ['GET', '/sources/catalog/entries'],
  ['PATCH', '/sources/catalog/layers/0'],
  ['DELETE', '/sources/catalog/cache'],
  ['DELETE', '/sources/catalog/stats'],
  ['GET', '/events'],
  ['GET', '/events/recent'],
  ['GET', '/events/stream'],
  ['GET', '/history/metrics'],
  ['GET', '/history/keys'],
  ['GET', '/history/benchmarks'],
  ['GET', '/history/settings'],
  ['POST', '/benchmark'],
];

describe('API security', () => {
  it.each(PROTECTED)('%s %s answers 401 without a session', async (method, url) => {
    const server = await app();
    const anonymous = await server.inject({ method: method as 'GET', url });
    const forged = await server.inject({ method: method as 'GET', url, headers: { authorization: 'Bearer forged' } });

    expect([anonymous.statusCode, forged.statusCode]).toEqual([401, 401]);
  });

  it.each(PROTECTED.filter(([, url]) => url !== '/events/stream'))(
    '%s %s accepts a Bearer token',
    async (method, url) => {
      const server = await app();
      const response = await server.inject({
        method: method as 'GET',
        url,
        headers: { authorization: `Bearer ${TOKEN}` },
      });

      expect(response.statusCode).not.toBe(401);
    }
  );

  it('leaves only health and sign-in open', async () => {
    const server = await app();
    const open = await Promise.all([
      server.inject('/health'),
      server.inject({ method: 'POST', url: '/auth/login', payload: { email: 'a@b.co', password: 'secret1' } }),
    ]);

    expect(open.map((response) => response.statusCode)).toEqual([200, 401]);
  });
});
