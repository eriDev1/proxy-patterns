export interface Book {
  workId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
  firstPublishYear?: number;
  description?: string;
  subjects: string[];
  gutenbergId?: string;
  syncedAt?: string;
}

export type CatalogQuery = { search: string; page: number; free?: boolean };

export interface CatalogPage {
  items: Book[];
  total: number;
}

export type BookQuery = { workId: string };

export const BOOK_COLUMNS =
  'work_id,title,authors,cover_url,first_publish_year,description,subjects,gutenberg_id,synced_at';
