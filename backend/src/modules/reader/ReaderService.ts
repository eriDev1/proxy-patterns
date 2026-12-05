import { DataFetcher } from '../../kit/DataFetcher';
import { HttpError } from '../../shared/HttpError';
import { Book, BookQuery } from '../catalog/types';
import { LibraryService } from '../library/LibraryService';
import { ReaderPage, TextQuery } from './types';

export class ReaderService {
  constructor(
    private readonly books: DataFetcher<BookQuery, Book>,
    private readonly texts: DataFetcher<TextQuery, string[]>,
    private readonly library: LibraryService,
    private readonly onError: (error: unknown) => void = () => undefined
  ) {}

  async page(userId: string, workId: string, page: number): Promise<ReaderPage> {
    const book = await this.books.fetch({ workId });
    if (!book.gutenbergId) throw new HttpError(404, 'There is no free text for this book');
    const pages = await this.texts.fetch({ gutenbergId: book.gutenbergId });
    const text = pages.at(page - 1);
    if (text === undefined) throw new HttpError(404, `This book has ${pages.length} pages`);
    this.library.saveProgress(userId, workId, page, pages.length).catch(this.onError);
    return { workId, title: book.title, authors: book.authors, page, pageCount: pages.length, text };
  }
}
