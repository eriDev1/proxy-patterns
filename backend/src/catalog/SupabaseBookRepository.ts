import { SupabaseClient } from '@supabase/supabase-js';
import { Book, NewBook } from './Book';
import { BookPage, BookQuery } from './BookQuery';
import { DuplicateIsbnError } from './DuplicateIsbnError';
import { IBookRepository } from './IBookRepository';

interface BookRow {
  id: string;
  title: string;
  author: string;
  isbn: string;
  created_at: string;
}

const TABLE = 'books';
const COLUMNS = 'id, title, author, isbn, created_at';
const UNIQUE_VIOLATION = '23505';

function toBook(row: BookRow): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    isbn: row.isbn,
    createdAt: row.created_at,
  };
}

function toSearchPattern(search: string): string {
  return `%${search.replace(/[,()%]/g, ' ').trim()}%`;
}

export class SupabaseBookRepository implements IBookRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findPage(query: BookQuery): Promise<BookPage> {
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let request = this.supabase
      .from(TABLE)
      .select(COLUMNS, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (query.search) {
      const pattern = toSearchPattern(query.search);
      request = request.or(`title.ilike.${pattern},author.ilike.${pattern},isbn.ilike.${pattern}`);
    }

    const { data, error, count } = await request;
    if (error) throw new Error(error.message);
    return { items: (data as BookRow[]).map(toBook), total: count ?? 0 };
  }

  async create(book: NewBook): Promise<Book> {
    const { data, error } = await this.supabase
      .from(TABLE)
      .insert(book)
      .select(COLUMNS)
      .single();
    if (error?.code === UNIQUE_VIOLATION) throw new DuplicateIsbnError(book.isbn);
    if (error) throw new Error(error.message);
    return toBook(data as BookRow);
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase.from(TABLE).delete().eq('id', id).select('id');
    if (error) throw new Error(error.message);
    return data.length > 0;
  }
}
