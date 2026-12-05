import { NewReadingListEntry, ReadingListChanges, ReadingListEntry } from './ReadingListEntry';

export interface IReadingListRepository {
  list(): Promise<ReadingListEntry[]>;
  add(entry: NewReadingListEntry): Promise<ReadingListEntry>;
  update(id: string, changes: ReadingListChanges): Promise<ReadingListEntry | undefined>;
  remove(id: string): Promise<boolean>;
}
