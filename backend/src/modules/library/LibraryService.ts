import { CachedSource } from '../../kit/CachedSource';
import { HttpError } from '../../shared/HttpError';
import { LibraryRepository } from './LibraryRepository';
import { BookChanges, LibraryEntry, LibraryQuery } from './types';

export class LibraryService {
  constructor(
    private readonly repository: LibraryRepository,
    private readonly library: CachedSource<LibraryQuery, LibraryEntry[]>
  ) {}

  list(query: LibraryQuery): Promise<LibraryEntry[]> {
    return this.library.fetcher.fetch(query);
  }

  async add(workId: string): Promise<LibraryEntry> {
    return this.changed(await this.repository.add(workId));
  }

  async update(id: string, changes: BookChanges): Promise<LibraryEntry> {
    return this.changed(await this.repository.update(id, changes));
  }

  async remove(id: string): Promise<void> {
    this.changed((await this.repository.remove(id)) || undefined);
  }

  private changed<T>(value: T | undefined): T {
    if (value === undefined) throw new HttpError(404, 'Book not found');
    this.library.invalidate();
    return value;
  }
}
