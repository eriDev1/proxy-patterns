import { describe, expect, it } from 'vitest';
import { DataFetcher } from '../../src/kit/DataFetcher';
import { ProxyChain } from '../../src/kit/ProxyChain';
import { Book } from '../../src/modules/catalog/types';
import { LibraryFetcher } from '../../src/modules/library/LibraryFetcher';
import { LibraryService } from '../../src/modules/library/LibraryService';
import { stripGutenberg } from '../../src/modules/reader/GutenbergBookFetcher';
import { Paginator } from '../../src/modules/reader/Paginator';
import { ReaderService } from '../../src/modules/reader/ReaderService';
import { TextQuery } from '../../src/modules/reader/types';
import { InMemoryBooks, InMemoryLibrary, book, testContext, tick } from '../fakes';

class CountingText implements DataFetcher<TextQuery, string[]> {
  downloads = 0;

  async fetch(): Promise<string[]> {
    this.downloads += 1;
    await tick();
    return ['It is a truth universally acknowledged.', 'Chapter 2', 'Chapter 3'];
  }
}

function setup() {
  const { context } = testContext('text');
  const austen: Book = { ...book('OL66554W', 'Pride and Prejudice'), gutenbergId: '1342' };
  const catalog = new InMemoryBooks([austen, book('OL27482W', 'The Hobbit')]);
  const libraryRepository = new InMemoryLibrary(catalog);
  const libraryChain = new ProxyChain(
    { name: 'library', label: '', description: '' },
    new LibraryFetcher(libraryRepository),
    context
  )
    .cache({ ttlMs: 60_000 })
    .build();
  const library = new LibraryService(libraryRepository, libraryChain);
  const origin = new CountingText();
  const texts = new ProxyChain({ name: 'text', label: '', description: '' }, origin, context)
    .cache({ ttlMs: 60_000 })
    .build();
  const books = { fetch: async ({ workId }: { workId: string }) => (await catalog.find(workId)) as Book };
  return { reader: new ReaderService(books, texts.fetcher, library), origin, library };
}

describe('Paginator', () => {
  it('joins hard-wrapped lines and cuts pages only between paragraphs', () => {
    const text = 'One\nline.\n\nTwo is a bit longer.\n\nThree.';
    const pages = new Paginator(26).paginate(text);

    expect(pages).toEqual(['One line.', 'Two is a bit longer.\n\nThree.']);
  });

  it('removes the Project Gutenberg header and licence', () => {
    const raw =
      'Licence\n*** START OF THE PROJECT GUTENBERG EBOOK PRIDE ***\nChapter 1\n*** END OF THE PROJECT GUTENBERG EBOOK';
    expect(stripGutenberg(raw)).toBe('Chapter 1');
  });
});

describe('ReaderService', () => {
  it('downloads the book once for many pages and many readers', async () => {
    const { reader, origin } = setup();
    const pages = await Promise.all([1, 2, 3, 1, 2].map((page) => reader.page('ana', 'OL66554W', page)));

    expect(origin.downloads).toBe(1);
    expect(pages.map((page) => `${page.page}/${page.pageCount}`)).toEqual(['1/3', '2/3', '3/3', '1/3', '2/3']);
  });

  it('answers 404 when there is no free text or the page is past the end', async () => {
    const { reader } = setup();

    await expect(reader.page('ana', 'OL27482W', 1)).rejects.toMatchObject({ statusCode: 404 });
    await expect(reader.page('ana', 'OL66554W', 9)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('saves progress, adding the book to the reader’s library as Reading', async () => {
    const { reader, library } = setup();
    await library.add('ana', 'OL66554W');
    await reader.page('ana', 'OL66554W', 2);
    await reader.page('ben', 'OL66554W', 3);
    for (let step = 0; step < 5; step += 1) await tick();

    expect(await library.list('ana')).toMatchObject([{ progressPage: 2, pageCount: 3, status: 'reading' }]);
    expect(await library.list('ben')).toMatchObject([{ progressPage: 3, pageCount: 3, status: 'reading' }]);
  });
});
