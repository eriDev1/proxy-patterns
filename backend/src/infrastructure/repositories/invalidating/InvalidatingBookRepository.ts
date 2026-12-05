import { BookFilter, IBookRepository } from '../../../domain/interfaces/IBookRepository';
import { ICacheInvalidator } from '../../../domain/interfaces/ICacheInvalidator';
import { PagedList } from '../../../domain/PagedList';
import { Book } from '../../../domain/entities/Book';

export class InvalidatingBookRepository implements IBookRepository {
  constructor(
    private readonly inner: IBookRepository,
    private readonly cache: ICacheInvalidator
  ) {}

  findById(id: string): Promise<Book | undefined> {
    return this.inner.findById(id);
  }

  findAll(filter: BookFilter): Promise<PagedList<Book>> {
    return this.inner.findAll(filter);
  }

  async create(book: Book): Promise<Book> {
    const created = await this.inner.create(book);
    this.cache.invalidate();
    return created;
  }

  async update(book: Book): Promise<Book> {
    const updated = await this.inner.update(book);
    this.cache.invalidate();
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.inner.delete(id);
    this.cache.invalidate();
    return deleted;
  }
}
