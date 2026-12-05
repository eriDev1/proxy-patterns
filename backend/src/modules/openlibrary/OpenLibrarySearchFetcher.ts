import { DataFetcher } from '../../kit/DataFetcher';
import { HttpGetJson } from '../../shared/httpGetJson';
import { SearchHit, SearchPage, SearchQuery, coverUrl } from './types';

interface SearchResponse {
  numFound?: number;
  docs?: { key?: string; title?: string; author_name?: string[]; first_publish_year?: number; cover_i?: number }[];
}

const PAGE_SIZE = 12;

export class OpenLibrarySearchFetcher implements DataFetcher<SearchQuery, SearchPage> {
  constructor(
    private readonly getJson: HttpGetJson,
    private readonly baseUrl = 'https://openlibrary.org'
  ) {}

  async fetch({ search, page }: SearchQuery): Promise<SearchPage> {
    const params = new URLSearchParams({
      q: search,
      page: String(page),
      limit: String(PAGE_SIZE),
      fields: 'key,title,author_name,first_publish_year,cover_i',
    });
    const response = (await this.getJson(`${this.baseUrl}/search.json?${params}`)) as SearchResponse;
    const docs = response.docs ?? [];
    const items = docs.flatMap((doc): SearchHit[] =>
      doc.key
        ? [
            {
              workId: doc.key.replace('/works/', ''),
              title: doc.title ?? 'Untitled',
              authors: doc.author_name ?? [],
              firstPublishYear: doc.first_publish_year,
              coverUrl: coverUrl(doc.cover_i, 'M'),
            },
          ]
        : []
    );
    return { items, total: response.numFound ?? items.length };
  }
}
