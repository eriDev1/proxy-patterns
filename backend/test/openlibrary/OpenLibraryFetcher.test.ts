import { describe, expect, it } from 'vitest';
import { OpenLibraryFetcher } from '../../src/openlibrary/OpenLibraryFetcher';

describe('OpenLibraryFetcher', () => {
  it('calls the search API with the query, page and a small field list', async () => {
    const urls: string[] = [];
    const fetcher = new OpenLibraryFetcher(async (url) => {
      urls.push(url);
      return { numFound: 0, docs: [] };
    }, 'https://example.test');

    await fetcher.fetch({ search: 'the hobbit', page: 2 });

    const url = new URL(urls[0]);
    expect(url.origin + url.pathname).toBe('https://example.test/search.json');
    expect(url.searchParams.get('q')).toBe('the hobbit');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('fields')).toContain('cover_i');
  });

  it('maps documents to books with cover URLs and safe defaults', async () => {
    const fetcher = new OpenLibraryFetcher(async () => ({
      numFound: 120,
      docs: [
        { key: '/works/OL1W', title: 'The Hobbit', author_name: ['J.R.R. Tolkien'], first_publish_year: 1937, edition_count: 300, cover_i: 42 },
        { key: '/works/OL2W' },
        { title: 'No key, skipped' },
      ],
    }));

    const page = await fetcher.fetch({ search: 'hobbit', page: 1 });

    expect(page.total).toBe(120);
    expect(page.items).toEqual([
      {
        key: '/works/OL1W',
        title: 'The Hobbit',
        authors: ['J.R.R. Tolkien'],
        firstPublishYear: 1937,
        editionCount: 300,
        coverUrl: 'https://covers.openlibrary.org/b/id/42-M.jpg',
      },
      { key: '/works/OL2W', title: 'Untitled', authors: [], firstPublishYear: undefined, editionCount: undefined, coverUrl: undefined },
    ]);
  });

  it('propagates upstream failures to the caller', async () => {
    const fetcher = new OpenLibraryFetcher(async () => {
      throw new Error('upstream down');
    });

    await expect(fetcher.fetch({ search: 'hobbit', page: 1 })).rejects.toThrow('upstream down');
  });
});
