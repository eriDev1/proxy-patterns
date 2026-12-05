import { IDataFetcher } from '../proxy/IDataFetcher';
import { HttpGetJson } from '../shared/httpGetJson';
import { WorkDetails, WorkQuery } from './OpenLibraryWork';
import { authorKeysOf, toWorkDetails } from './toWorkDetails';

const MAX_AUTHORS = 3;

export class OpenLibraryWorkFetcher implements IDataFetcher<WorkQuery, WorkDetails> {
  constructor(
    private readonly getJson: HttpGetJson,
    private readonly baseUrl = 'https://openlibrary.org'
  ) {}

  async fetch(query: WorkQuery): Promise<WorkDetails> {
    const work = await this.getJson(`${this.baseUrl}/works/${query.workId}.json`);
    const authors = await Promise.all(
      authorKeysOf(work, MAX_AUTHORS).map(async (key) => {
        const author = (await this.getJson(`${this.baseUrl}${key}.json`)) as { name?: string };
        return author.name ?? 'Unknown author';
      })
    );
    return toWorkDetails(query.workId, work, authors);
  }
}
