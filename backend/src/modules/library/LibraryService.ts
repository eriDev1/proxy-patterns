import { CachedSource } from '../../kit/CachedSource';
import { HttpError } from '../../shared/HttpError';
import { LibraryRepository } from './LibraryRepository';
import { BookChanges, LibraryEntry, LibraryQuery } from './types';

export class LibraryService {
  constructor(
    private readonly repository: LibraryRepository,
    private readonly library: CachedSource<LibraryQuery, LibraryEntry[]>
  ) {}

  list(userId: string, query: LibraryQuery = {}): Promise<LibraryEntry[]> {
    return this.library.fetcher.fetch({ ...query, userId });
  }

  async add(userId: string, workId: string): Promise<LibraryEntry> {
    return this.changed(userId, await this.repository.add(userId, workId));
  }

  async update(userId: string, id: string, changes: BookChanges): Promise<LibraryEntry> {
    return this.changed(userId, await this.repository.update(userId, id, changes));
  }

  async remove(userId: string, id: string): Promise<void> {
    this.changed(userId, (await this.repository.remove(userId, id)) || undefined);
  }

  private changed<T>(userId: string, value: T | undefined): T {
    if (value === undefined) throw new HttpError(404, 'Book not found');
    this.library.invalidate({ userId });
    return value;
  }
}
