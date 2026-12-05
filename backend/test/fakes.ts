import { IClock } from '../src/shared/IClock';
import { IDataFetcher } from '../src/proxy/IDataFetcher';
import { CacheEvent, CacheEventType } from '../src/proxy/events/CacheEvent';
import { ICacheObserver } from '../src/proxy/events/ICacheObserver';
import { ICacheInvalidator } from '../src/proxy/ICacheInvalidator';
import { Book, NewBook } from '../src/catalog/Book';
import { BookPage, BookQuery } from '../src/catalog/BookQuery';
import { IBookRepository } from '../src/catalog/IBookRepository';
import { BenchmarkRunRecord, CacheEventRecord, CacheKeyStats, MinuteMetrics, SettingsChange } from '../src/history/HistoryRecords';
import { IHistoryStore } from '../src/history/IHistoryStore';

export class FakeClock implements IClock {
  private current = 0;

  now(): number {
    return this.current;
  }

  advance(ms: number): void {
    this.current += ms;
  }
}

export interface SearchQuery {
  search: string;
}

export interface SearchResult {
  search: string;
  call: number;
}

export class CountingFetcher implements IDataFetcher<SearchQuery, SearchResult> {
  calls = 0;
  private gate: Promise<void> = Promise.resolve();
  private release: () => void = () => undefined;
  failNext = false;

  hold(): void {
    this.gate = new Promise((resolve) => {
      this.release = resolve;
    });
  }

  open(): void {
    this.release();
  }

  async fetch(query: SearchQuery): Promise<SearchResult> {
    this.calls += 1;
    const call = this.calls;
    await this.gate;
    if (this.failNext) {
      this.failNext = false;
      throw new Error('origin unavailable');
    }
    return { search: query.search, call };
  }
}

export class RecordingObserver implements ICacheObserver {
  readonly events: CacheEvent[] = [];

  notify(event: CacheEvent): void {
    this.events.push(event);
  }

  types(): CacheEventType[] {
    return this.events.map((event) => event.type);
  }

  count(type: CacheEventType): number {
    return this.events.filter((event) => event.type === type).length;
  }
}

export class InMemoryBookRepository implements IBookRepository {
  readonly books: Book[] = [];
  findPageCalls = 0;

  async findPage(query: BookQuery): Promise<BookPage> {
    this.findPageCalls += 1;
    const start = (query.page - 1) * query.pageSize;
    return { items: this.books.slice(start, start + query.pageSize), total: this.books.length };
  }

  async create(book: NewBook): Promise<Book> {
    const created = {
      ...book,
      id: `00000000-0000-4000-8000-${String(this.books.length).padStart(12, '0')}`,
      createdAt: '2026-12-05T00:00:00.000Z',
    };
    this.books.unshift(created);
    return created;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.books.findIndex((book) => book.id === id);
    if (index === -1) return false;
    this.books.splice(index, 1);
    return true;
  }
}

export class CountingInvalidator implements ICacheInvalidator {
  calls = 0;

  invalidate(): void {
    this.calls += 1;
  }
}

export class InMemoryHistoryStore implements IHistoryStore {
  events: CacheEventRecord[] = [];
  metrics: MinuteMetrics[] = [];
  runs: BenchmarkRunRecord[] = [];
  changes: SettingsChange[] = [];
  failNext = false;

  private guard(): void {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('relation does not exist');
    }
  }

  async insertEvents(events: CacheEventRecord[]): Promise<void> {
    this.guard();
    this.events.push(...events);
  }

  async upsertMetrics(metrics: MinuteMetrics[]): Promise<void> {
    this.guard();
    for (const metric of metrics) {
      this.metrics = this.metrics.filter((row) => !(row.source === metric.source && row.bucketStart === metric.bucketStart));
      this.metrics.push({ ...metric });
    }
  }

  async insertBenchmarkRun(run: BenchmarkRunRecord): Promise<void> {
    this.runs.push(run);
  }

  async insertSettingsChanges(changes: SettingsChange[]): Promise<void> {
    this.changes.push(...changes);
  }

  async metricsSince(): Promise<MinuteMetrics[]> {
    return this.metrics;
  }

  async topKeys(): Promise<CacheKeyStats[]> {
    return [];
  }

  async benchmarkRuns(): Promise<BenchmarkRunRecord[]> {
    return this.runs;
  }

  async settingsChanges(): Promise<SettingsChange[]> {
    return this.changes;
  }
}
