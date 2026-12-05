export interface OpenLibraryQuery {
  search: string;
  page: number;
}

export interface OpenLibraryBook {
  key: string;
  title: string;
  authors: string[];
  firstPublishYear?: number;
  editionCount?: number;
  coverUrl?: string;
}

export interface OpenLibraryPage {
  items: OpenLibraryBook[];
  total: number;
}
