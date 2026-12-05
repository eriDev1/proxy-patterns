import 'dotenv/config';
import { buildApp } from './app';
import { SourceInfo } from './kit/CachedSource';
import { DataFetcher } from './kit/DataFetcher';
import { ProxyChain } from './kit/ProxyChain';
import { Query } from './kit/cache/cacheKey';
import { systemClock as clock } from './kit/Clock';
import { EventBus } from './kit/events/EventBus';
import { BenchmarkService } from './modules/benchmark/BenchmarkService';
import { EventRecorder } from './modules/history/EventRecorder';
import { MinuteMetricsRecorder } from './modules/history/MinuteMetricsRecorder';
import { SupabaseHistoryRepository } from './modules/history/SupabaseHistoryRepository';
import { LibraryFetcher } from './modules/library/LibraryFetcher';
import { LibraryService } from './modules/library/LibraryService';
import { SupabaseLibraryRepository } from './modules/library/SupabaseLibraryRepository';
import { OpenLibrarySearchFetcher } from './modules/openlibrary/OpenLibrarySearchFetcher';
import { OpenLibraryWorkFetcher } from './modules/openlibrary/OpenLibraryWorkFetcher';
import { SourcesService } from './modules/sources/SourcesService';
import { createHttpGetJson } from './shared/httpGetJson';
import { createSupabaseClient } from './shared/supabase';

const PORT = Number(process.env.PORT ?? 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
const LIBRARY_LATENCY_MS = Number(process.env.SIMULATED_LATENCY_MS ?? 1_500);
const USER_AGENT = 'CachingProxyDemo/1.0 (university design patterns project)';
const HISTORY_FLUSH_MS = 5_000;
const SYNC_EVERY_MS = 10 * 60_000;

async function main() {
  const supabase = createSupabaseClient(process.env);
  const getJson = createHttpGetJson(USER_AGENT, 20_000);
  const bus = new EventBus();
  const infrastructure = { clock, events: bus };

  const openLibraryChain = <TQuery extends Query<TQuery>, TResult>(
    info: SourceInfo,
    origin: DataFetcher<TQuery, TResult>,
    cache: { ttlMs: number; maxEntries: number }
  ) =>
    new ProxyChain(info, origin, infrastructure)
      .delay(0)
      .metrics('origin')
      .rateLimit(3, 5)
      .cache(cache)
      .metrics('edge')
      .build();

  const search = openLibraryChain(
    { name: 'openlibrary', label: 'Open Library search', description: 'openlibrary.org search API over the internet' },
    new OpenLibrarySearchFetcher(getJson),
    { ttlMs: 60_000, maxEntries: 50 }
  );
  const works = openLibraryChain(
    { name: 'works', label: 'Book details', description: 'openlibrary.org work and author lookups' },
    new OpenLibraryWorkFetcher(getJson),
    { ttlMs: 600_000, maxEntries: 100 }
  );

  const libraryRepository = new SupabaseLibraryRepository(supabase);
  const library = new ProxyChain(
    { name: 'library', label: 'My library', description: 'Saved books in Supabase behind a simulated slow link' },
    new LibraryFetcher(libraryRepository),
    infrastructure
  )
    .delay(LIBRARY_LATENCY_MS)
    .metrics('origin')
    .rateLimit(50, 100)
    .cache({ ttlMs: 30_000 })
    .metrics('edge')
    .build();

  const history = new SupabaseHistoryRepository(supabase);
  const libraryService = new LibraryService(libraryRepository, library, works.fetcher, clock);
  const app = await buildApp({
    bus,
    search: search.fetcher,
    works: works.fetcher,
    library: libraryService,
    sources: new SourcesService([library, search, works], (changes) => history.insertSettingsChanges(changes)),
    benchmark: new BenchmarkService(library, (run) => history.insertBenchmarkRun(run), clock),
    history,
    corsOrigin: CORS_ORIGIN,
    logger: true,
  });

  let warned = false;
  const warnOnce = (error: unknown) => {
    if (warned) return;
    warned = true;
    app.log.warn({ err: error }, 'History could not be saved. Check the Supabase migrations.');
  };
  const eventRecorder = new EventRecorder(history, warnOnce);
  const minuteMetrics = new MinuteMetricsRecorder(history, clock, warnOnce);
  bus.subscribe(eventRecorder);
  bus.subscribe(minuteMetrics);
  bus.subscribe({
    notify: (event) =>
      app.log.info(
        { cache: event.type, source: event.source },
        `cache ${event.type} ${event.key}${event.durationMs === undefined ? '' : ` (${event.durationMs.toFixed(1)} ms)`}`
      ),
  });

  setInterval(() => void Promise.all([eventRecorder.flush(), minuteMetrics.flush()]), HISTORY_FLUSH_MS).unref();
  setInterval(() => void libraryService.sync().catch(warnOnce), SYNC_EVERY_MS).unref();

  await app.listen({ port: PORT, host: '0.0.0.0' });
}

void main();
