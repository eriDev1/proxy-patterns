import { DataFetcher } from '../../kit/DataFetcher';
import { HttpError } from '../../shared/HttpError';
import { Paginator } from './Paginator';
import { TextQuery } from './types';

const USER_AGENT = 'CachingProxyDemo/1.0 (university design patterns project)';
const START = /\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n/i;
const END = /\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i;

export function stripGutenberg(text: string): string {
  const start = START.exec(text);
  const body = start ? text.slice(start.index + start[0].length) : text;
  const end = END.exec(body);
  return (end ? body.slice(0, end.index) : body).trim();
}

export class GutenbergBookFetcher implements DataFetcher<TextQuery, string[]> {
  constructor(
    private readonly paginator = new Paginator(),
    private readonly baseUrl = 'https://www.gutenberg.org/cache/epub'
  ) {}

  async fetch({ gutenbergId }: TextQuery): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/${gutenbergId}/pg${gutenbergId}.txt`, {
      headers: { 'User-Agent': USER_AGENT },
    }).catch(() => undefined);
    if (!response?.ok) throw new HttpError(502, 'Project Gutenberg did not answer. Try again in a moment.');
    return this.paginator.paginate(stripGutenberg(await response.text()));
  }
}
