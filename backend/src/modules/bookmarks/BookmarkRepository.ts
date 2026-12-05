import { Bookmark, BookmarkQuery, NewBookmark } from './types';

export interface BookmarkRepository {
  list(query: BookmarkQuery): Promise<Bookmark[]>;
  add(userId: string, bookmark: NewBookmark): Promise<Bookmark>;
  remove(userId: string, id: string): Promise<boolean>;
}
