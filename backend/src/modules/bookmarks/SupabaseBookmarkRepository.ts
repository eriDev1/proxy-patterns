import { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../../shared/HttpError';
import { orThrow } from '../../shared/rows';
import { BookmarkRepository } from './BookmarkRepository';
import { Bookmark, BookmarkQuery, NewBookmark } from './types';

const COLUMNS = 'id,page,note,created_at,book:books!inner(work_id,title,cover_url)';

interface BookmarkRow {
  id: string;
  page: number;
  note: string;
  created_at: string;
  book: { work_id: string; title: string; cover_url: string | null };
}

function toBookmark(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    workId: row.book.work_id,
    title: row.book.title,
    coverUrl: row.book.cover_url ?? undefined,
    page: row.page,
    note: row.note,
    createdAt: row.created_at,
  };
}

export class SupabaseBookmarkRepository implements BookmarkRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async list({ userId, workId }: BookmarkQuery): Promise<Bookmark[]> {
    let query = this.table().select(COLUMNS).eq('user_id', userId).order('created_at', { ascending: false });
    if (workId) query = query.eq('book.work_id', workId);
    return orThrow(await query).map((row) => toBookmark(row as unknown as BookmarkRow));
  }

  async add(userId: string, { workId, page, note }: NewBookmark): Promise<Bookmark> {
    const book = orThrow<{ id: string } | null>(
      await this.supabase.from('books').select('id').eq('work_id', workId).maybeSingle()
    );
    if (!book) throw new HttpError(404, `Book ${workId} is not in the catalogue`);
    const row = orThrow(
      await this.table().insert({ user_id: userId, book_id: book.id, page, note }).select(COLUMNS).single()
    );
    return toBookmark(row as unknown as BookmarkRow);
  }

  async remove(userId: string, id: string): Promise<boolean> {
    return orThrow(await this.table().delete().eq('id', id).eq('user_id', userId).select('id')).length > 0;
  }

  private table() {
    return this.supabase.from('bookmarks');
  }
}
