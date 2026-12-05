import { IDataFetcher } from '../../domain/interfaces/IDataFetcher';
import { BookFilter, IBookRepository } from '../../domain/interfaces/IBookRepository';
import { PagedList } from '../../domain/PagedList';
import { Book } from '../../domain/entities/Book';
import { SimulatedLatency } from './SimulatedLatency';

export class BookCatalogFetcher implements IDataFetcher<BookFilter, PagedList<Book>> {
  constructor(
    private readonly bookRepository: IBookRepository,
    private readonly latency: SimulatedLatency
  ) {}

  async fetch(filter: BookFilter): Promise<PagedList<Book>> {
    await this.latency.wait();
    return this.bookRepository.findAll(filter);
  }
}
