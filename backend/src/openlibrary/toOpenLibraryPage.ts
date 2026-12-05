import { OpenLibraryBook, OpenLibraryPage } from './OpenLibraryQuery';

interface SearchDocument {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  edition_count?: number;
  cover_i?: number;
}

interface SearchResponse {
  numFound?: number;
  docs?: SearchDocument[];
}

const COVER_BASE_URL = 'https://covers.openlibrary.org/b/id';

function toBook(document: SearchDocument): OpenLibraryBook {
  return {
    key: document.key ?? '',
    title: document.title ?? 'Untitled',
    authors: document.author_name ?? [],
    firstPublishYear: document.first_publish_year,
    editionCount: document.edition_count,
    coverUrl: document.cover_i ? `${COVER_BASE_URL}/${document.cover_i}-M.jpg` : undefined,
  };
}

export function toOpenLibraryPage(body: unknown): OpenLibraryPage {
  const response = (body ?? {}) as SearchResponse;
  const documents = response.docs ?? [];
  return {
    items: documents.filter((document) => document.key).map(toBook),
    total: response.numFound ?? documents.length,
  };
}
