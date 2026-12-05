import { DataFetcher } from '../../kit/DataFetcher';
import { LibraryRepository } from './LibraryRepository';
import { LibraryEntry, LibraryQuery } from './types';

export class LibraryFetcher implements DataFetcher<LibraryQuery, LibraryEntry[]> {
  constructor(private readonly repository: LibraryRepository) {}

  fetch(query: LibraryQuery): Promise<LibraryEntry[]> {
    return this.repository.list(query);
  }
}
