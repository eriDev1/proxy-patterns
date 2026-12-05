import { ICacheInvalidator } from '../proxy/ICacheInvalidator';
import { Book, NewBook } from './Book';
import { IBookRepository } from './IBookRepository';

export class CatalogEditor {
  constructor(
    private readonly repository: IBookRepository,
    private readonly cache: ICacheInvalidator
  ) {}

  async add(book: NewBook): Promise<Book> {
    const created = await this.repository.create(book);
    this.cache.invalidate();
    return created;
  }

  async remove(id: string): Promise<boolean> {
    const removed = await this.repository.delete(id);
    if (removed) {
      this.cache.invalidate();
    }
    return removed;
  }
}
