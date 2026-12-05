import { LibraryBook, LibraryQuery, NewLibraryBook } from './types';

export type BookUpdate = Partial<Omit<LibraryBook, 'rating'>> & { rating?: number | null };

export interface LibraryRepository {
  list(query: LibraryQuery): Promise<LibraryBook[]>;
  add(book: NewLibraryBook): Promise<LibraryBook>;
  update(id: string, changes: BookUpdate): Promise<LibraryBook | undefined>;
  remove(id: string): Promise<boolean>;
}
