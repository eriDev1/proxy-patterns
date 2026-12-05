export interface SearchQuery {
  search: string;
  page: number;
}

export interface SearchHit {
  workId: string;
  title: string;
  authors: string[];
  firstPublishYear?: number;
  coverUrl?: string;
}

export interface SearchPage {
  items: SearchHit[];
  total: number;
}

export interface WorkQuery {
  workId: string;
}

export interface WorkDetails {
  workId: string;
  title: string;
  authors: string[];
  description?: string;
  subjects: string[];
  firstPublishDate?: string;
  coverUrl?: string;
}

export const coverUrl = (id: number | undefined, size: 'M' | 'L') =>
  id && id > 0 ? `https://covers.openlibrary.org/b/id/${id}-${size}.jpg` : undefined;
