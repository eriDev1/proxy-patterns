import { describe, expect, it } from 'vitest';
import { OpenLibrarySearchFetcher } from '../../src/modules/openlibrary/OpenLibrarySearchFetcher';
import { OpenLibraryWorkFetcher } from '../../src/modules/openlibrary/OpenLibraryWorkFetcher';

describe('Open Library adapters', () => {
  it('maps a search response to clean search hits', async () => {
    const urls: string[] = [];
    const fetcher = new OpenLibrarySearchFetcher(async (url) => {
      urls.push(url);
      return {
        numFound: 2,
        docs: [{ key: '/works/OL1W', title: 'Dune', author_name: ['Frank Herbert'], cover_i: 7 }, { title: 'no key' }],
      };
    }, 'https://example.test');

    expect(await fetcher.fetch({ search: 'dune', page: 2 })).toEqual({
      total: 2,
      items: [
        {
          workId: 'OL1W',
          title: 'Dune',
          authors: ['Frank Herbert'],
          firstPublishYear: undefined,
          coverUrl: 'https://covers.openlibrary.org/b/id/7-M.jpg',
        },
      ],
    });
    expect(urls[0]).toContain('https://example.test/search.json?q=dune&page=2');
  });

  it('loads a work and the names of its authors', async () => {
    const fetcher = new OpenLibraryWorkFetcher(async (url) =>
      url.includes('/authors/')
        ? { name: 'J.R.R. Tolkien' }
        : {
            title: 'The Hobbit',
            description: { value: 'A tale.' },
            covers: [-1, 9],
            authors: [{ author: { key: '/authors/OL26320A' } }],
          }
    );

    expect(await fetcher.fetch({ workId: 'OL27482W' })).toEqual({
      workId: 'OL27482W',
      title: 'The Hobbit',
      authors: ['J.R.R. Tolkien'],
      description: 'A tale.',
      subjects: [],
      firstPublishDate: undefined,
      coverUrl: 'https://covers.openlibrary.org/b/id/9-L.jpg',
    });
  });
});
