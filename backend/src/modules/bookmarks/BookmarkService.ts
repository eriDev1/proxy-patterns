import { CachedSource } from '../../kit/CachedSource';
import { HttpError } from '../../shared/HttpError';
import { BookmarkRepository } from './BookmarkRepository';
import { Bookmark, BookmarkQuery, NewBookmark } from './types';

export class BookmarkService {
  constructor(
    private readonly repository: BookmarkRepository,
    private readonly bookmarks: CachedSource<BookmarkQuery, Bookmark[]>
  ) {}

  list(userId: string, workId?: string): Promise<Bookmark[]> {
    return this.bookmarks.fetcher.fetch({ userId, workId });
  }

  async add(userId: string, bookmark: NewBookmark): Promise<Bookmark> {
    return this.changed(userId, await this.repository.add(userId, bookmark));
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.changed(userId, (await this.repository.remove(userId, id)) || undefined);
  }

  private async changed<T>(userId: string, value: T | undefined): Promise<T> {
    if (value === undefined) throw new HttpError(404, 'Bookmark not found');
    this.bookmarks.invalidate({ userId });
    this.bookmarks.put({ userId }, await this.repository.list({ userId }));
    return value;
  }
}
