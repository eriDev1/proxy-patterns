import { DataFetcher } from '../../kit/DataFetcher';
import { LibraryRepository } from './LibraryRepository';
import { LibraryBook, LibraryQuery } from './types';

export class LibraryFetcher implements DataFetcher<LibraryQuery, LibraryBook[]> {
  constructor(private readonly repository: LibraryRepository) {}

  fetch(query: LibraryQuery): Promise<LibraryBook[]> {
    return this.repository.list(query);
  }
}
