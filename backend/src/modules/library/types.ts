export const READING_STATUSES = ['to_read', 'reading', 'done'] as const;

export type ReadingStatus = (typeof READING_STATUSES)[number];

export interface LibraryBook {
  id: string;
  workId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
  firstPublishYear?: number;
  description?: string;
  subjects: string[];
  status: ReadingStatus;
  rating?: number;
  addedAt: string;
  updatedAt: string;
  syncedAt?: string;
}

export type NewLibraryBook = Pick<LibraryBook, 'workId' | 'title' | 'authors' | 'coverUrl' | 'firstPublishYear'>;

export interface BookChanges {
  status?: ReadingStatus;
  rating?: number | null;
}

export type LibraryQuery = { status?: string; search?: string };

export interface SyncResult {
  updated: number;
  unchanged: number;
  failed: number;
}
