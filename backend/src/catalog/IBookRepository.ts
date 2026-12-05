import { Book, NewBook } from './Book';
import { BookPage, BookQuery } from './BookQuery';

export interface IBookRepository {
  findPage(query: BookQuery): Promise<BookPage>;
  create(book: NewBook): Promise<Book>;
  delete(id: string): Promise<boolean>;
}
