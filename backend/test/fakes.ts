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
import { BookRepository } from '../src/modules/catalog/BookRepository';
import { Book, CatalogPage, CatalogQuery } from '../src/modules/catalog/types';
import { LibraryRepository } from '../src/modules/library/LibraryRepository';
import { BookChanges, LibraryEntry, LibraryQuery } from '../src/modules/library/types';
import { BookmarkRepository } from '../src/modules/bookmarks/BookmarkRepository';
import { Bookmark, BookmarkQuery, NewBookmark } from '../src/modules/bookmarks/types';
import { ReminderRepository } from '../src/modules/reminders/ReminderRepository';
import { DueReminder, NewReminder, Reminder } from '../src/modules/reminders/types';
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

export const book = (workId: string, title: string): Book => ({ workId, title, authors: ['Author'], subjects: [] });

export class InMemoryBooks implements BookRepository {
  searches = 0;

  constructor(readonly books: Book[] = [book('OL27482W', 'The Hobbit'), book('OL893414W', 'Dune')]) {}

  async search({ search, free }: CatalogQuery): Promise<CatalogPage> {
    this.searches += 1;
    const items = this.books.filter(
      (candidate) => candidate.title.toLowerCase().includes(search) && (!free || candidate.gutenbergId !== undefined)
    );
    return { items, total: items.length };
  }

  async find(workId: string): Promise<Book | undefined> {
    return this.books.find((candidate) => candidate.workId === workId);
  }
}

export class InMemoryLibrary implements LibraryRepository {
  entries: LibraryEntry[] = [];
  listCalls = 0;

  constructor(private readonly catalog = new InMemoryBooks()) {}

  async list({ userId, status }: LibraryQuery): Promise<LibraryEntry[]> {
    this.listCalls += 1;
    return this.mine(userId).filter((entry) => !status || entry.status === status);
  }

  async add(userId: string, workId: string): Promise<LibraryEntry> {
    const found = await this.catalog.find(workId);
    if (!found) throw new HttpError(404, 'not in catalogue');
    if (this.mine(userId).some((entry) => entry.workId === workId)) throw new HttpError(409, 'duplicate');
    const entry: LibraryEntry & { userId: string } = {
      userId,
      ...found,
      id: `00000000-0000-4000-8000-${String(this.entries.length).padStart(12, '0')}`,
      status: 'to_read',
      addedAt: '2026-12-05T00:00:00.000Z',
      updatedAt: '2026-12-05T00:00:00.000Z',
    };
    this.entries.push(entry);
    return entry;
  }

  async update(userId: string, id: string, changes: BookChanges): Promise<LibraryEntry | undefined> {
    const entry = this.mine(userId).find((existing) => existing.id === id);
    if (entry) Object.assign(entry, changes, { rating: changes.rating ?? entry.rating });
    return entry;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const before = this.entries.length;
    this.entries = this.entries.filter((entry) => !(entry.id === id && this.owner(entry) === userId));
    return this.entries.length < before;
  }

  private mine(userId?: string): LibraryEntry[] {
    return this.entries.filter((entry) => this.owner(entry) === userId);
  }

  private owner(entry: LibraryEntry): string {
    return (entry as LibraryEntry & { userId: string }).userId;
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

export class InMemoryBookmarks implements BookmarkRepository {
  bookmarks: (Bookmark & { userId: string })[] = [];
  listCalls = 0;

  async list({ userId, workId }: BookmarkQuery): Promise<Bookmark[]> {
    this.listCalls += 1;
    return this.bookmarks.filter((mark) => mark.userId === userId && (!workId || mark.workId === workId));
  }

  async add(userId: string, { workId, page, note }: NewBookmark): Promise<Bookmark> {
    if (workId === 'OL1W') throw new HttpError(404, 'not in catalogue');
    const bookmark = {
      userId,
      id: `00000000-0000-4000-8000-${String(this.bookmarks.length).padStart(12, '0')}`,
      workId,
      title: 'The Hobbit',
      page,
      note,
      createdAt: '2026-12-05T00:00:00.000Z',
    };
    this.bookmarks.push(bookmark);
    return bookmark;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const before = this.bookmarks.length;
    this.bookmarks = this.bookmarks.filter((mark) => !(mark.id === id && mark.userId === userId));
    return this.bookmarks.length < before;
  }
}

export class InMemoryReminders implements ReminderRepository {
  reminders: DueReminder[] = [];

  async list(userId: string): Promise<Reminder[]> {
    return this.reminders.filter((reminder) => reminder.userId === userId);
  }

  async create(userId: string, reminder: NewReminder): Promise<Reminder> {
    const created = { ...reminder, userId, id: `r${this.reminders.length + 1}` };
    this.reminders.push(created);
    return created;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const before = this.reminders.length;
    this.reminders = this.reminders.filter((reminder) => !(reminder.id === id && reminder.userId === userId));
    return this.reminders.length < before;
  }

  async due(now: Date, limit: number): Promise<DueReminder[]> {
    return this.reminders
      .filter((reminder) => !reminder.deliveredAt && Date.parse(reminder.remindAt) <= now.getTime())
      .slice(0, limit);
  }

  async markDelivered(id: string, at: Date): Promise<void> {
    this.find(id).deliveredAt = at.toISOString();
  }

  async reschedule(id: string, remindAt: Date): Promise<void> {
    this.find(id).remindAt = remindAt.toISOString();
  }

  private find(id: string): DueReminder {
    const reminder = this.reminders.find((candidate) => candidate.id === id);
    if (!reminder) throw new Error(`no reminder ${id}`);
    return reminder;
  }
}
