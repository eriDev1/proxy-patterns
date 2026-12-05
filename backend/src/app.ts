import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import Fastify, { FastifyError, FastifyInstance } from 'fastify';
import { DataFetcher } from './kit/DataFetcher';
import { AuthService } from './modules/auth/AuthService';
import { authRoutes } from './modules/auth/auth.routes';
import { authenticateWith } from './modules/auth/authenticate';
import { RateLimitError } from './kit/RateLimitError';
import { EventBus } from './kit/events/EventBus';
import { Notifier } from './kit/events/Notifier';
import { BookmarkService } from './modules/bookmarks/BookmarkService';
import { bookmarkRoutes } from './modules/bookmarks/bookmarks.routes';
import { ReaderService } from './modules/reader/ReaderService';
import { readerRoutes } from './modules/reader/reader.routes';
import { ReminderService } from './modules/reminders/ReminderService';
import { reminderRoutes } from './modules/reminders/reminders.routes';
import { ReminderNotification } from './modules/reminders/types';
import { BenchmarkService } from './modules/benchmark/BenchmarkService';
import { benchmarkRoutes } from './modules/benchmark/benchmark.routes';
import { eventRoutes } from './modules/events/events.routes';
import { HistoryRepository } from './modules/history/HistoryRepository';
import { historyRoutes } from './modules/history/history.routes';
import { LibraryService } from './modules/library/LibraryService';
import { libraryRoutes } from './modules/library/library.routes';
import { catalogRoutes } from './modules/catalog/catalog.routes';
import { Book, BookQuery, CatalogPage, CatalogQuery } from './modules/catalog/types';
import { SourcesService } from './modules/sources/SourcesService';
import { sourceRoutes } from './modules/sources/sources.routes';

export interface AppDependencies {
  auth: AuthService;
  bus: EventBus;
  search: DataFetcher<CatalogQuery, CatalogPage>;
  books: DataFetcher<BookQuery, Book>;
  library: LibraryService;
  reader: ReaderService;
  bookmarks: BookmarkService;
  reminders: ReminderService;
  notifier: Notifier<ReminderNotification>;
  sources: SourcesService;
  benchmark: BenchmarkService;
  history: HistoryRepository;
  corsOrigin: string;
  secureCookies?: boolean;
  logger?: boolean;
}

export async function buildApp(dependencies: AppDependencies): Promise<FastifyInstance> {
  const {
    auth,
    bus,
    search,
    books,
    library,
    reader,
    bookmarks,
    reminders,
    notifier,
    sources,
    benchmark,
    history,
    corsOrigin,
  } = dependencies;
  const app = Fastify({ logger: dependencies.logger ?? false, disableRequestLogging: true });

  await app.register(cookie);
  await app.register(cors, { origin: corsOrigin, credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE'] });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500;
    if (error instanceof RateLimitError) reply.header('Retry-After', Math.ceil(error.retryAfterMs / 1000));
    if (statusCode >= 500) request.log.error(error);
    return reply.code(statusCode).send({ error: error.statusCode ? error.message : 'Internal server error' });
  });

  const authenticate = authenticateWith(auth);

  app.get('/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, {
    prefix: '/auth',
    service: auth,
    authenticate,
    secureCookies: dependencies.secureCookies ?? false,
  });
  await app.register(async (api) => {
    api.addHook('onRequest', authenticate);
    await api.register(catalogRoutes, { prefix: '/catalog', search, books });
    await api.register(libraryRoutes, { prefix: '/library', service: library });
    await api.register(readerRoutes, { prefix: '/reader', service: reader });
    await api.register(bookmarkRoutes, { prefix: '/bookmarks', service: bookmarks });
    await api.register(reminderRoutes, { prefix: '/reminders', service: reminders });
    await api.register(sourceRoutes, { prefix: '/sources', service: sources });
    await api.register(eventRoutes, { prefix: '/events', bus, notifier, repository: history, corsOrigin });
    await api.register(historyRoutes, { prefix: '/history', repository: history });
    await api.register(benchmarkRoutes, { prefix: '/benchmark', service: benchmark });
  });
  return app;
}
