import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { BenchmarkRunner } from './benchmark/BenchmarkRunner';
import { BookCatalogFetcher } from './catalog/BookCatalogFetcher';
import { BookPage, BookQuery } from './catalog/BookQuery';
import { CatalogEditor } from './catalog/CatalogEditor';
import { SimulatedLatency } from './shared/SimulatedLatency';
import { SupabaseBookRepository } from './catalog/SupabaseBookRepository';
import { createSupabaseClient } from './catalog/createSupabaseClient';
import { registerBenchmarkRoutes } from './http/benchmarkRoutes';
import { registerBookRoutes } from './http/bookRoutes';
import { registerEventRoutes } from './http/eventRoutes';
import { registerOpenLibraryRoutes } from './http/openLibraryRoutes';
import { registerSourceRoutes } from './http/sourceRoutes';
import { registerHistoryRoutes } from './http/historyRoutes';
import { registerReadingListRoutes } from './http/readingListRoutes';
import { registerWorkRoutes } from './http/workRoutes';
import { CacheEventRecorder } from './history/CacheEventRecorder';
import { MinuteMetricsObserver } from './history/MinuteMetricsObserver';
import { SupabaseHistoryStore } from './history/SupabaseHistoryStore';
import { OpenLibraryWorkFetcher } from './openlibrary/OpenLibraryWorkFetcher';
import { WorkDetails, WorkQuery } from './openlibrary/OpenLibraryWork';
import { SupabaseReadingListRepository } from './readinglist/SupabaseReadingListRepository';
import { OpenLibraryFetcher } from './openlibrary/OpenLibraryFetcher';
import { OpenLibraryPage, OpenLibraryQuery } from './openlibrary/OpenLibraryQuery';
import { EventHistoryCacheObserver } from './proxy/events/EventHistoryCacheObserver';
import { LoggerCacheObserver } from './proxy/events/LoggerCacheObserver';
import { StatsCacheObserver } from './proxy/events/StatsCacheObserver';
import { SourceRegistry } from './sources/SourceRegistry';
import { createSource } from './sources/createSource';
import { SystemClock } from './shared/SystemClock';
import { createHttpGetJson } from './shared/httpGetJson';
import { readNumber } from './shared/readNumber';

const USER_AGENT = 'CachingProxyDemo/1.0 (university design patterns project)';
const UPSTREAM_TIMEOUT_MS = 20_000;
const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:3000';

const HISTORY_FLUSH_MS = 5_000;

const app = Fastify({ logger: true, disableRequestLogging: true });
const supabase = createSupabaseClient(process.env);

let historyWarningShown = false;
const reportHistoryError = (error: unknown) => {
  if (historyWarningShown) return;
  historyWarningShown = true;
  app.log.warn({ err: error }, 'History tables are not available. Run supabase/migration_002 to enable persistence.');
};

const clock = new SystemClock();
const stats = new StatsCacheObserver();
const history = new EventHistoryCacheObserver();
const historyStore = new SupabaseHistoryStore(supabase);
const eventRecorder = new CacheEventRecorder(historyStore, reportHistoryError);
const minuteMetrics = new MinuteMetricsObserver(historyStore, clock, reportHistoryError);
const infrastructure = {
  clock,
  observers: [new LoggerCacheObserver(app.log), stats, history, eventRecorder, minuteMetrics],
};

const repository = new SupabaseBookRepository(supabase);
const getJson = createHttpGetJson(USER_AGENT, UPSTREAM_TIMEOUT_MS);
const latency = new SimulatedLatency(readNumber(process.env.SIMULATED_LATENCY_MS));

const books = createSource<BookQuery, BookPage>(
  {
    name: 'books',
    label: 'Book catalogue',
    description: 'Supabase PostgreSQL with simulated latency',
    realFetcher: new BookCatalogFetcher(repository, latency),
    cache: {
      ttlMs: readNumber(process.env.CACHE_TTL_MS),
      maxEntries: readNumber(process.env.CACHE_MAX_ENTRIES),
    },
    rateLimit: { requestsPerSecond: 50, burst: 100 },
    latency,
  },
  infrastructure
);

const openLibrary = createSource<OpenLibraryQuery, OpenLibraryPage>(
  {
    name: 'openlibrary',
    label: 'Open Library',
    description: 'Public openlibrary.org search API over the internet',
    realFetcher: new OpenLibraryFetcher(getJson),
    cache: { ttlMs: 60_000, maxEntries: 50 },
    rateLimit: { requestsPerSecond: 3, burst: 5 },
  },
  infrastructure
);

const works = createSource<WorkQuery, WorkDetails>(
  {
    name: 'works',
    label: 'Book details',
    description: 'openlibrary.org work and author lookups',
    realFetcher: new OpenLibraryWorkFetcher(getJson),
    cache: { ttlMs: 600_000, maxEntries: 100 },
    rateLimit: { requestsPerSecond: 3, burst: 5 },
  },
  infrastructure
);

const registry = new SourceRegistry();
registry.register(books);
registry.register(openLibrary);
registry.register(works);

const safely = <T>(task: (value: T) => Promise<void>) => (value: T) => task(value).catch(reportHistoryError);

const editor = new CatalogEditor(repository, books.cache);

async function start() {
  await app.register(cors, { origin: corsOrigin, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] });

  app.get('/health', async () => ({ status: 'ok' }));
  registerBookRoutes(app, { catalog: books.fetcher, editor });
  registerOpenLibraryRoutes(app, openLibrary.fetcher);
  registerWorkRoutes(app, works.fetcher);
  registerReadingListRoutes(app, new SupabaseReadingListRepository(supabase));
  registerSourceRoutes(app, {
    registry,
    stats,
    history,
    recordSettingsChanges: safely((changes) => historyStore.insertSettingsChanges(changes)),
  });
  registerEventRoutes(app, { history, corsOrigin });
  registerBenchmarkRoutes(app, {
    source: books,
    stats,
    runner: new BenchmarkRunner(clock),
    saveRun: safely((run) => historyStore.insertBenchmarkRun(run)),
  });
  registerHistoryRoutes(app, historyStore);

  setInterval(() => {
    void eventRecorder.flush();
    void minuteMetrics.flush();
  }, HISTORY_FLUSH_MS).unref();

  await app.listen({ port: readNumber(process.env.PORT) ?? 4000, host: '0.0.0.0' });
}

start().catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
