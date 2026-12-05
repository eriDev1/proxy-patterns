import 'dotenv/config';
import { buildApp } from './app';
import { CacheWarmer } from './kit/workers/CacheWarmer';
import { SourceInfo } from './kit/CachedSource';
import { systemClock as clock } from './kit/Clock';
import { DataFetcher } from './kit/DataFetcher';
import { ProxyChain } from './kit/ProxyChain';
import { Query } from './kit/cache/cacheKey';
import { EventBus } from './kit/events/EventBus';
import { AuthService } from './modules/auth/AuthService';
import { SupabaseAuthGateway } from './modules/auth/SupabaseAuthGateway';
import { Notifier } from './kit/events/Notifier';
import { BookmarkFetcher } from './modules/bookmarks/BookmarkFetcher';
import { BookmarkService } from './modules/bookmarks/BookmarkService';
import { SupabaseBookmarkRepository } from './modules/bookmarks/SupabaseBookmarkRepository';
import { GutenbergBookFetcher } from './modules/reader/GutenbergBookFetcher';
import { ReaderService } from './modules/reader/ReaderService';
import { ReminderScheduler } from './modules/reminders/ReminderScheduler';
import { ReminderService } from './modules/reminders/ReminderService';
import { SupabaseReminderRepository } from './modules/reminders/SupabaseReminderRepository';
import { ReminderNotification } from './modules/reminders/types';
import { BenchmarkService } from './modules/benchmark/BenchmarkService';
import { BookDetailsFetcher } from './modules/catalog/BookDetailsFetcher';
import { CatalogSearchFetcher } from './modules/catalog/CatalogSearchFetcher';
import { SupabaseBookRepository } from './modules/catalog/SupabaseBookRepository';
import { EventRecorder } from './modules/history/EventRecorder';
import { MinuteMetricsRecorder } from './modules/history/MinuteMetricsRecorder';
import { SupabaseHistoryRepository } from './modules/history/SupabaseHistoryRepository';
import { LibraryFetcher } from './modules/library/LibraryFetcher';
import { LibraryService } from './modules/library/LibraryService';
import { SupabaseLibraryRepository } from './modules/library/SupabaseLibraryRepository';
import { SourcesService } from './modules/sources/SourcesService';
import { createSupabaseClient } from './shared/supabase';

const PORT = Number(process.env.PORT ?? 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
const LATENCY_MS = Number(process.env.SIMULATED_LATENCY_MS ?? 1_500);
const HISTORY_FLUSH_MS = 5_000;
const MINUTE_MS = 60_000;

async function main() {
  const supabase = createSupabaseClient(process.env);
  const bus = new EventBus();

  const slowSupabase = <TQuery extends Query<TQuery>, TResult>(
    info: SourceInfo,
    origin: DataFetcher<TQuery, TResult>,
    ttlMs: number
  ) =>
    new ProxyChain(info, origin, { clock, events: bus })
      .delay(LATENCY_MS)
      .metrics('origin')
      .rateLimit(20, 40)
      .cache({ ttlMs, staleWhileRevalidateMs: 60 * MINUTE_MS })
      .metrics('edge');

  const books = new SupabaseBookRepository(supabase);
  const libraryRepository = new SupabaseLibraryRepository(supabase);
  const catalog = slowSupabase(
    { name: 'catalog', label: 'Catalogue search', description: 'Books in Supabase, imported daily from Open Library' },
    new CatalogSearchFetcher(books),
    10 * MINUTE_MS
  ).build();
  const details = slowSupabase(
    { name: 'book', label: 'Book details', description: 'One book from the Supabase catalogue' },
    new BookDetailsFetcher(books),
    60 * MINUTE_MS
  ).build();
  const library = slowSupabase(
    { name: 'library', label: 'My library', description: 'Your reading list in Supabase' },
    new LibraryFetcher(libraryRepository),
    MINUTE_MS
  )
    .requireOwner('userId')
    .build();
  const texts = new ProxyChain(
    { name: 'text', label: 'Book text', description: 'Full text from Project Gutenberg, split into pages' },
    new GutenbergBookFetcher(),
    { clock, events: bus }
  )
    .metrics('origin')
    .rateLimit(2, 4)
    .cache({
      ttlMs: 24 * 60 * MINUTE_MS,
      staleWhileRevalidateMs: 24 * 60 * MINUTE_MS,
      maxEntries: 20,
      evictionPolicy: 'lfu',
    })
    .metrics('edge')
    .build();
  const bookmarkRepository = new SupabaseBookmarkRepository(supabase);
  const bookmarks = slowSupabase(
    { name: 'bookmarks', label: 'Bookmarks', description: 'Your saved pages and notes in Supabase' },
    new BookmarkFetcher(bookmarkRepository),
    5 * MINUTE_MS
  )
    .requireOwner('userId')
    .build();
  const sources = [catalog, details, library, texts, bookmarks];
  const warmer = new CacheWarmer([catalog, details, library, bookmarks], clock, {
    intervalMs: 5_000,
    aheadMs: 15_000,
    minHits: 1,
  });

  const history = new SupabaseHistoryRepository(supabase);
  const notifier = new Notifier<ReminderNotification>();
  const reminderRepository = new SupabaseReminderRepository(supabase);
  const scheduler = new ReminderScheduler(reminderRepository, notifier, clock);
  const libraryService = new LibraryService(libraryRepository, library);
  const app = await buildApp({
    auth: new AuthService(
      new SupabaseAuthGateway(supabase, process.env.SUPABASE_URL ?? '', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '')
    ),
    bus,
    search: catalog.fetcher,
    books: details.fetcher,
    library: libraryService,
    reader: new ReaderService(details.fetcher, texts.fetcher, libraryService),
    bookmarks: new BookmarkService(bookmarkRepository, bookmarks),
    reminders: new ReminderService(reminderRepository, clock),
    notifier,
    sources: new SourcesService(sources, (changes) => history.insertSettingsChanges(changes), warmer),
    benchmark: new BenchmarkService(catalog, (run) => history.insertBenchmarkRun(run), clock),
    history,
    corsOrigin: CORS_ORIGIN,
    secureCookies: CORS_ORIGIN.startsWith('https://'),
    logger: true,
  });

  let warned = false;
  const warnOnce = (error: unknown) => {
    if (warned) return;
    warned = true;
    app.log.warn({ err: error }, 'History could not be saved. Check the Supabase schema.');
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

  warmer.start();
  scheduler.start((error) => app.log.warn({ err: error }, 'Reminders could not be checked'));
  await app.listen({ port: PORT, host: '0.0.0.0' });
}

void main();
