import { IDataFetcher } from '../proxy/IDataFetcher';
import { HttpGetJson } from '../shared/httpGetJson';
import { OpenLibraryPage, OpenLibraryQuery } from './OpenLibraryQuery';
import { toOpenLibraryPage } from './toOpenLibraryPage';

const PAGE_SIZE = 12;
const FIELDS = 'key,title,author_name,first_publish_year,edition_count,cover_i';

export class OpenLibraryFetcher implements IDataFetcher<OpenLibraryQuery, OpenLibraryPage> {
  constructor(
    private readonly getJson: HttpGetJson,
    private readonly baseUrl = 'https://openlibrary.org'
  ) {}

  async fetch(query: OpenLibraryQuery): Promise<OpenLibraryPage> {
    const params = new URLSearchParams({
      q: query.search,
      page: String(query.page),
      limit: String(PAGE_SIZE),
      fields: FIELDS,
    });
    const body = await this.getJson(`${this.baseUrl}/search.json?${params.toString()}`);
    return toOpenLibraryPage(body);
  }
}
