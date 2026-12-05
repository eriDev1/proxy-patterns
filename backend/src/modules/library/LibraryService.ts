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

  async saveProgress(userId: string, workId: string, page: number, pageCount: number): Promise<void> {
    const entry =
      (await this.list(userId)).find((candidate) => candidate.workId === workId) ?? (await this.add(userId, workId));
    if (entry.progressPage === page && entry.pageCount === pageCount) return;
    const status = entry.status === 'to_read' ? 'reading' : entry.status;
    await this.update(userId, entry.id, { progressPage: page, pageCount, status });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.changed(userId, (await this.repository.remove(userId, id)) || undefined);
  }

  private async changed<T>(userId: string, value: T | undefined): Promise<T> {
    if (value === undefined) throw new HttpError(404, 'Book not found');
    this.library.invalidate({ userId });
    this.library.put({ userId }, await this.repository.list({ userId }));
    return value;
  }
}
