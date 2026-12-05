import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { BookCatalogFetcher } from './catalog/BookCatalogFetcher';
import { BookPage, BookQuery } from './catalog/BookQuery';
import { CatalogEditor } from './catalog/CatalogEditor';
import { SimulatedLatency } from './catalog/SimulatedLatency';
import { SupabaseBookRepository } from './catalog/SupabaseBookRepository';
import { createSupabaseClient } from './catalog/createSupabaseClient';
import { registerBookRoutes } from './http/bookRoutes';
import { registerCacheRoutes } from './http/cacheRoutes';
import { CacheProxy } from './proxy/CacheProxy';
import { CacheSettings } from './proxy/CacheSettings';
import { EventHistoryCacheObserver } from './proxy/events/EventHistoryCacheObserver';
import { LoggerCacheObserver } from './proxy/events/LoggerCacheObserver';
import { StatsCacheObserver } from './proxy/events/StatsCacheObserver';
import { InMemoryCacheStore } from './proxy/store/InMemoryCacheStore';
import { SystemClock } from './shared/SystemClock';
import { readNumber } from './shared/readNumber';

const app = Fastify({ logger: true, disableRequestLogging: true });

const settings = new CacheSettings({
  ttlMs: readNumber(process.env.CACHE_TTL_MS),
  maxEntries: readNumber(process.env.CACHE_MAX_ENTRIES),
});
const latency = new SimulatedLatency(readNumber(process.env.SIMULATED_LATENCY_MS));
const stats = new StatsCacheObserver();
const history = new EventHistoryCacheObserver();

const repository = new SupabaseBookRepository(createSupabaseClient(process.env));

const catalog = new CacheProxy<BookQuery, BookPage>({
  namespace: 'books',
  realFetcher: new BookCatalogFetcher(repository, latency),
  store: new InMemoryCacheStore(settings),
  settings,
  clock: new SystemClock(),
  observers: [new LoggerCacheObserver(app.log), stats, history],
});

const editor = new CatalogEditor(repository, catalog);

async function start() {
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  });

  app.get('/health', async () => ({ status: 'ok' }));
  registerBookRoutes(app, { catalog, editor });
  registerCacheRoutes(app, { cache: catalog, settings, latency, stats, history });

  await app.listen({ port: readNumber(process.env.PORT) ?? 4000, host: '0.0.0.0' });
}

start().catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
