import { DataFetcher } from '../../kit/DataFetcher';
import { BookRepository } from './BookRepository';
import { CatalogPage, CatalogQuery } from './types';

export class CatalogSearchFetcher implements DataFetcher<CatalogQuery, CatalogPage> {
  constructor(private readonly repository: BookRepository) {}

  fetch(query: CatalogQuery): Promise<CatalogPage> {
    return this.repository.search(query);
  }
}
