import { IDataFetcher } from '../proxy/IDataFetcher';
import { BookPage, BookQuery } from './BookQuery';
import { IBookRepository } from './IBookRepository';
import { SimulatedLatency } from '../shared/SimulatedLatency';

export class BookCatalogFetcher implements IDataFetcher<BookQuery, BookPage> {
  constructor(
    private readonly repository: IBookRepository,
    private readonly latency: SimulatedLatency
  ) {}

  async fetch(query: BookQuery): Promise<BookPage> {
    await this.latency.wait();
    return this.repository.findPage(query);
  }
}
