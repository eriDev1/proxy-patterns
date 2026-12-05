import { DataFetcher } from '../../kit/DataFetcher';
import { BookmarkRepository } from './BookmarkRepository';
import { Bookmark, BookmarkQuery } from './types';

export class BookmarkFetcher implements DataFetcher<BookmarkQuery, Bookmark[]> {
  constructor(private readonly repository: BookmarkRepository) {}

  fetch(query: BookmarkQuery): Promise<Bookmark[]> {
    return this.repository.list(query);
  }
}
