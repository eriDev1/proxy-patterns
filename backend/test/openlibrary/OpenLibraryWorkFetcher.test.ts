import { describe, expect, it } from 'vitest';
import { OpenLibraryWorkFetcher } from '../../src/openlibrary/OpenLibraryWorkFetcher';

const WORK = {
  title: 'The Hobbit',
  description: { type: '/type/text', value: 'A tale of high adventure.' },
  subjects: ['Fantasy', 'Dragons'],
  first_publish_date: 'January 1938',
  covers: [-1, 14627509],
  authors: [{ author: { key: '/authors/OL26320A' } }],
};

describe('OpenLibraryWorkFetcher', () => {
  it('loads the work and the names of its authors', async () => {
    const urls: string[] = [];
    const fetcher = new OpenLibraryWorkFetcher(async (url) => {
      urls.push(url);
      return url.includes('/authors/') ? { name: 'J.R.R. Tolkien' } : WORK;
    }, 'https://example.test');

    const details = await fetcher.fetch({ workId: 'OL27482W' });

    expect(urls).toEqual(['https://example.test/works/OL27482W.json', 'https://example.test/authors/OL26320A.json']);
    expect(details).toEqual({
      workId: 'OL27482W',
      title: 'The Hobbit',
      authors: ['J.R.R. Tolkien'],
      description: 'A tale of high adventure.',
      subjects: ['Fantasy', 'Dragons'],
      firstPublishDate: 'January 1938',
      coverUrl: 'https://covers.openlibrary.org/b/id/14627509-L.jpg',
    });
  });

  it('accepts a plain string description and missing fields', async () => {
    const fetcher = new OpenLibraryWorkFetcher(async () => ({ title: 'Dune', description: 'Desert planet.' }));

    expect(await fetcher.fetch({ workId: 'OL1W' })).toMatchObject({ description: 'Desert planet.', authors: [], subjects: [], coverUrl: undefined });
  });
});
