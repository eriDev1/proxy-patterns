import { WorkDetails } from './OpenLibraryWork';

interface WorkDocument {
  title?: string;
  description?: string | { value?: string };
  subjects?: string[];
  first_publish_date?: string;
  covers?: number[];
  authors?: { author?: { key?: string } }[];
}

const COVER_BASE_URL = 'https://covers.openlibrary.org/b/id';
const MAX_SUBJECTS = 12;

export function authorKeysOf(body: unknown, limit: number): string[] {
  const work = (body ?? {}) as WorkDocument;
  return (work.authors ?? [])
    .map((entry) => entry.author?.key)
    .filter((key): key is string => typeof key === 'string')
    .slice(0, limit);
}

export function toWorkDetails(workId: string, body: unknown, authors: string[]): WorkDetails {
  const work = (body ?? {}) as WorkDocument;
  const description = typeof work.description === 'string' ? work.description : work.description?.value;
  const cover = work.covers?.find((id) => id > 0);
  return {
    workId,
    title: work.title ?? 'Untitled',
    authors,
    description,
    subjects: (work.subjects ?? []).slice(0, MAX_SUBJECTS),
    firstPublishDate: work.first_publish_date,
    coverUrl: cover ? `${COVER_BASE_URL}/${cover}-L.jpg` : undefined,
  };
}
