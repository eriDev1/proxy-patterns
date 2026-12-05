import { DataFetcher } from '../../kit/DataFetcher';
import { HttpGetJson } from '../../shared/httpGetJson';
import { WorkDetails, WorkQuery, coverUrl } from './types';

interface WorkDocument {
  title?: string;
  description?: string | { value?: string };
  subjects?: string[];
  first_publish_date?: string;
  covers?: number[];
  authors?: { author?: { key?: string } }[];
}

const MAX_AUTHORS = 3;
const MAX_SUBJECTS = 12;

export class OpenLibraryWorkFetcher implements DataFetcher<WorkQuery, WorkDetails> {
  constructor(
    private readonly getJson: HttpGetJson,
    private readonly baseUrl = 'https://openlibrary.org'
  ) {}

  async fetch({ workId }: WorkQuery): Promise<WorkDetails> {
    const work = (await this.getJson(`${this.baseUrl}/works/${workId}.json`)) as WorkDocument;
    const authorKeys = (work.authors ?? []).flatMap((entry) => entry.author?.key ?? []).slice(0, MAX_AUTHORS);
    const authors = await Promise.all(authorKeys.map((key) => this.authorName(key)));
    return {
      workId,
      title: work.title ?? 'Untitled',
      authors,
      description: typeof work.description === 'string' ? work.description : work.description?.value,
      subjects: (work.subjects ?? []).slice(0, MAX_SUBJECTS),
      firstPublishDate: work.first_publish_date,
      coverUrl: coverUrl(
        work.covers?.find((id) => id > 0),
        'L'
      ),
    };
  }

  private async authorName(key: string): Promise<string> {
    const author = (await this.getJson(`${this.baseUrl}${key}.json`)) as { name?: string };
    return author.name ?? 'Unknown author';
  }
}
