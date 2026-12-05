import { Book } from '../catalog/types';

export const READING_STATUSES = ['to_read', 'reading', 'done'] as const;

export type ReadingStatus = (typeof READING_STATUSES)[number];

export interface LibraryEntry extends Book {
  id: string;
  status: ReadingStatus;
  rating?: number;
  progressPage?: number;
  pageCount?: number;
  addedAt: string;
  updatedAt: string;
}

export interface BookChanges {
  status?: ReadingStatus;
  rating?: number | null;
  progressPage?: number;
  pageCount?: number;
}

export type LibraryQuery = { userId?: string; status?: string };
