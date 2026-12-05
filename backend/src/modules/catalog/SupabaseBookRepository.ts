import { SupabaseClient } from '@supabase/supabase-js';
import { fromRow, orThrow } from '../../shared/rows';
import { BookRepository } from './BookRepository';
import { BOOK_COLUMNS, Book, CatalogPage, CatalogQuery } from './types';

export const PAGE_SIZE = 12;

export class SupabaseBookRepository implements BookRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async search({ search, page, free }: CatalogQuery): Promise<CatalogPage> {
    const from = (page - 1) * PAGE_SIZE;
    const term = search.replace(/[^\p{L}\p{N} '-]/gu, ' ').trim();
    let query = this.supabase
      .from('books')
      .select(BOOK_COLUMNS, { count: 'exact' })
      .order('first_publish_year', { ascending: false, nullsFirst: false })
      .range(from, from + PAGE_SIZE - 1);
    if (free) query = query.not('gutenberg_id', 'is', null);
    if (term) query = query.or(`title.ilike.%${term}%,author_names.ilike.%${term}%`);
    const result = await query;
    return { items: orThrow(result).map((row) => fromRow<Book>(row)), total: result.count ?? 0 };
  }

  async find(workId: string): Promise<Book | undefined> {
    const row = orThrow(await this.supabase.from('books').select(BOOK_COLUMNS).eq('work_id', workId).maybeSingle());
    return row ? fromRow<Book>(row) : undefined;
  }
}
