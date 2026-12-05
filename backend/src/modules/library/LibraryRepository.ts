import { BookChanges, LibraryEntry, LibraryQuery } from './types';

export interface LibraryRepository {
  list(query: LibraryQuery): Promise<LibraryEntry[]>;
  add(userId: string, workId: string): Promise<LibraryEntry>;
  update(userId: string, id: string, changes: BookChanges): Promise<LibraryEntry | undefined>;
  remove(userId: string, id: string): Promise<boolean>;
}
