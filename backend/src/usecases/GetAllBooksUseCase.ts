import { IUseCase } from '../domain/interfaces/IUseCase';
import { IDataFetcher } from '../domain/interfaces/IDataFetcher';
import { BookFilter } from '../domain/interfaces/IBookRepository';
import { PagedList } from '../domain/PagedList';
import { Book } from '../domain/entities/Book';

export class GetAllBooksUseCase implements IUseCase<BookFilter, Promise<PagedList<Book>>> {
  constructor(private readonly bookCatalog: IDataFetcher<BookFilter, PagedList<Book>>) {}

  execute(filter: BookFilter): Promise<PagedList<Book>> {
    return this.bookCatalog.fetch(filter);
  }
}
