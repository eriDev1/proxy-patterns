import { Clock } from '../src/kit/Clock';
import { DataFetcher } from '../src/kit/DataFetcher';
import { ProxyContext } from '../src/kit/FetcherProxy';
import { CacheEventType, RecordedEvent } from '../src/kit/events/CacheEvent';
import { EventBus } from '../src/kit/events/EventBus';
import { HistoryRepository } from '../src/modules/history/HistoryRepository';
import {
  BenchmarkRun,
  EventPage,
  EventRecord,
  KeyStats,
  MinuteMetrics,
  SettingsChange,
} from '../src/modules/history/types';
import { BookUpdate, LibraryRepository } from '../src/modules/library/LibraryRepository';
import { LibraryBook, LibraryQuery, NewLibraryBook } from '../src/modules/library/types';
import { HttpError } from '../src/shared/HttpError';

export class FakeClock implements Clock {
  private current = 0;
  readonly slept: number[] = [];

  now(): number {
    return this.current;
  }

  advance(ms: number): void {
    this.current += ms;
  }

  async sleep(ms: number): Promise<void> {
    this.slept.push(ms);
    this.current += ms;
  }
}

export type SearchQuery = { search: string };

export interface SearchResult {
  search: string;
  call: number;
}

export class CountingFetcher implements DataFetcher<SearchQuery, SearchResult> {
  calls = 0;
  failNext = false;
  private gate: Promise<void> = Promise.resolve();
  private release: () => void = () => undefined;

  hold(): void {
    this.gate = new Promise((resolve) => (this.release = resolve));
  }

  open(): void {
    this.release();
  }

  async fetch(query: SearchQuery): Promise<SearchResult> {
    const call = ++this.calls;
    await this.gate;
    if (this.failNext) {
      this.failNext = false;
      throw new Error('origin unavailable');
    }
    return { search: query.search, call };
  }
}

export function testContext(source = 'books') {
  const clock = new FakeClock();
  const events = new EventBus();
  const seen: RecordedEvent[] = [];
  events.subscribe({ notify: (event) => seen.push(event) });
  const context: ProxyContext = { source, clock, events };
  return {
    clock,
    events,
    context,
    types: () => seen.map((event) => event.type),
    count: (type: CacheEventType) => seen.filter((event) => event.type === type).length,
    keys: (type: CacheEventType) => seen.filter((event) => event.type === type).map((event) => event.key),
  };
}

export const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

export class InMemoryLibrary implements LibraryRepository {
  books: LibraryBook[] = [];
  listCalls = 0;

  async list({ status }: LibraryQuery): Promise<LibraryBook[]> {
    this.listCalls += 1;
    return this.books.filter((book) => !status || book.status === status);
  }

  async add(book: NewLibraryBook): Promise<LibraryBook> {
    if (this.books.some((existing) => existing.workId === book.workId)) throw new HttpError(409, 'duplicate');
    const created: LibraryBook = {
      authors: [],
      ...book,
      id: `00000000-0000-4000-8000-${String(this.books.length).padStart(12, '0')}`,
      subjects: [],
      status: 'to_read',
      addedAt: '2026-12-05T00:00:00.000Z',
      updatedAt: '2026-12-05T00:00:00.000Z',
    };
    this.books.push(created);
    return created;
  }

  async update(id: string, changes: BookUpdate): Promise<LibraryBook | undefined> {
    const book = this.books.find((existing) => existing.id === id);
    if (book) Object.assign(book, changes, { rating: changes.rating ?? book.rating });
    return book;
  }

  async remove(id: string): Promise<boolean> {
    const before = this.books.length;
    this.books = this.books.filter((book) => book.id !== id);
    return this.books.length < before;
  }
}

export class InMemoryHistory implements HistoryRepository {
  recorded: EventRecord[] = [];
  metrics: MinuteMetrics[] = [];
  runs: BenchmarkRun[] = [];
  changes: SettingsChange[] = [];
  failNext = false;

  async insertEvents(events: EventRecord[]): Promise<void> {
    this.guard();
    this.recorded.push(...events);
  }

  async events(): Promise<EventPage> {
    return { items: [], nextCursor: null };
  }

  async upsertMetrics(metrics: MinuteMetrics[]): Promise<void> {
    this.guard();
    for (const metric of metrics) {
      this.metrics = this.metrics.filter(
        (row) => !(row.source === metric.source && row.bucketStart === metric.bucketStart)
      );
      this.metrics.push({ ...metric });
    }
  }

  async insertBenchmarkRun(run: BenchmarkRun): Promise<void> {
    this.runs.push(run);
  }

  async insertSettingsChanges(changes: SettingsChange[]): Promise<void> {
    this.changes.push(...changes);
  }

  async metricsSince(): Promise<MinuteMetrics[]> {
    return this.metrics;
  }

  async topKeys(): Promise<KeyStats[]> {
    return [];
  }

  async benchmarkRuns(): Promise<BenchmarkRun[]> {
    return this.runs;
  }

  async settingsChanges(): Promise<SettingsChange[]> {
    return this.changes;
  }

  private guard(): void {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('relation does not exist');
    }
  }
}
