import { BookChanges, LibraryEntry, LibraryQuery } from './types';

export interface LibraryRepository {
  list(query: LibraryQuery): Promise<LibraryEntry[]>;
  add(workId: string): Promise<LibraryEntry>;
  update(id: string, changes: BookChanges): Promise<LibraryEntry | undefined>;
  remove(id: string): Promise<boolean>;
}
