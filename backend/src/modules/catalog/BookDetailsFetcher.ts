import { DataFetcher } from '../../kit/DataFetcher';
import { HttpError } from '../../shared/HttpError';
import { BookRepository } from './BookRepository';
import { Book, BookQuery } from './types';

export class BookDetailsFetcher implements DataFetcher<BookQuery, Book> {
  constructor(private readonly repository: BookRepository) {}

  async fetch({ workId }: BookQuery): Promise<Book> {
    const book = await this.repository.find(workId);
    if (!book) throw new HttpError(404, `Book ${workId} is not in the catalogue`);
    return book;
  }
}
