export type ReadingStatus = 'to_read' | 'reading' | 'done';

export const READING_STATUSES: readonly ReadingStatus[] = ['to_read', 'reading', 'done'];

export interface ReadingListEntry {
  id: string;
  workId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
  firstPublishYear?: number;
  status: ReadingStatus;
  rating?: number;
  addedAt: string;
  updatedAt: string;
}

export interface NewReadingListEntry {
  workId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
  firstPublishYear?: number;
}

export interface ReadingListChanges {
  status?: ReadingStatus;
  rating?: number | null;
}
