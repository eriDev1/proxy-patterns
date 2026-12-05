import { CachedSource } from '../../kit/CachedSource';
import { Clock } from '../../kit/Clock';
import { DataFetcher } from '../../kit/DataFetcher';
import { RateLimitError } from '../../kit/RateLimitError';
import { HttpError } from '../../shared/HttpError';
import { WorkDetails, WorkQuery } from '../openlibrary/types';
import { BookUpdate, LibraryRepository } from './LibraryRepository';
import { BookChanges, LibraryBook, LibraryQuery, NewLibraryBook, SyncResult } from './types';

const SYNCED_FIELDS = ['title', 'authors', 'coverUrl', 'description', 'subjects'] as const;
const MAX_ATTEMPTS = 3;

export class LibraryService {
  private running?: Promise<SyncResult>;

  constructor(
    private readonly repository: LibraryRepository,
    private readonly library: CachedSource<LibraryQuery, LibraryBook[]>,
    private readonly works: DataFetcher<WorkQuery, WorkDetails>,
    private readonly clock: Clock
  ) {}

  list(query: LibraryQuery): Promise<LibraryBook[]> {
    return this.library.fetcher.fetch(query);
  }

  async add(book: NewLibraryBook): Promise<LibraryBook> {
    return this.changed(await this.repository.add(book));
  }

  async update(id: string, changes: BookChanges): Promise<LibraryBook> {
    return this.changed(await this.repository.update(id, changes));
  }

  async remove(id: string): Promise<void> {
    this.changed((await this.repository.remove(id)) || undefined);
  }

  sync(): Promise<SyncResult> {
    this.running ??= this.syncAll().finally(() => (this.running = undefined));
    return this.running;
  }

  private async syncAll(): Promise<SyncResult> {
    const result: SyncResult = { updated: 0, unchanged: 0, failed: 0 };
    for (const book of await this.repository.list({})) {
      try {
        const changes = this.differences(book, await this.details(book.workId));
        await this.repository.update(book.id, { ...changes, syncedAt: new Date(this.clock.now()).toISOString() });
        result[Object.keys(changes).length > 0 ? 'updated' : 'unchanged'] += 1;
      } catch {
        result.failed += 1;
      }
    }
    this.library.invalidate();
    return result;
  }

  private async details(workId: string, attempt = 1): Promise<WorkDetails> {
    try {
      return await this.works.fetch({ workId });
    } catch (error) {
      if (!(error instanceof RateLimitError) || attempt >= MAX_ATTEMPTS) throw error;
      await this.clock.sleep(error.retryAfterMs);
      return this.details(workId, attempt + 1);
    }
  }

  private differences(book: LibraryBook, details: WorkDetails): BookUpdate {
    const changes: BookUpdate = {};
    for (const field of SYNCED_FIELDS) {
      const value = details[field];
      const keepCover = field === 'coverUrl' && book.coverUrl !== undefined;
      if (value !== undefined && !keepCover && JSON.stringify(value) !== JSON.stringify(book[field])) {
        Object.assign(changes, { [field]: value });
      }
    }
    return changes;
  }

  private changed<T>(value: T | undefined): T {
    if (value === undefined) throw new HttpError(404, 'Book not found');
    this.library.invalidate();
    return value;
  }
}
