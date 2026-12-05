import { Book, CatalogPage, CatalogQuery } from './types';

export interface BookRepository {
  search(query: CatalogQuery): Promise<CatalogPage>;
  find(workId: string): Promise<Book | undefined>;
}
