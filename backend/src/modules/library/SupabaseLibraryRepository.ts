import { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../../shared/HttpError';
import { fromRow, orThrow, toRow } from '../../shared/rows';
import { Book, BOOK_COLUMNS } from '../catalog/types';
import { LibraryRepository } from './LibraryRepository';
import { BookChanges, LibraryEntry, LibraryQuery } from './types';

const ENTRY_COLUMNS = `id,status,rating,progress_page,page_count,added_at,updated_at,book:books(${BOOK_COLUMNS})`;
const UNIQUE_VIOLATION = '23505';

type EntryRow = Record<string, unknown> & { book: Record<string, unknown> };

function toEntry({ book, ...entry }: EntryRow): LibraryEntry {
  return { ...fromRow<Book>(book), ...fromRow<Omit<LibraryEntry, keyof Book>>(entry) };
}

export class SupabaseLibraryRepository implements LibraryRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async list({ userId, status }: LibraryQuery): Promise<LibraryEntry[]> {
    let query = this.table().select(ENTRY_COLUMNS).eq('user_id', userId).order('added_at', { ascending: false });
    if (status) query = query.eq('status', status);
    return orThrow(await query).map((row) => toEntry(row as unknown as EntryRow));
  }

  async add(userId: string, workId: string): Promise<LibraryEntry> {
    const book = orThrow<{ id: string } | null>(
      await this.supabase.from('books').select('id').eq('work_id', workId).maybeSingle()
    );
    if (!book) throw new HttpError(404, `Book ${workId} is not in the catalogue`);
    const result = await this.table().insert({ user_id: userId, book_id: book.id }).select(ENTRY_COLUMNS).single();
    if (result.error?.code === UNIQUE_VIOLATION) throw new HttpError(409, 'This book is already in your library');
    return toEntry(orThrow(result) as unknown as EntryRow);
  }

  async update(userId: string, id: string, changes: BookChanges): Promise<LibraryEntry | undefined> {
    const row = { ...toRow(changes), updated_at: new Date().toISOString() };
    const data = orThrow(
      await this.table().update(row).eq('id', id).eq('user_id', userId).select(ENTRY_COLUMNS).maybeSingle()
    );
    return data ? toEntry(data as unknown as EntryRow) : undefined;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    return orThrow(await this.table().delete().eq('id', id).eq('user_id', userId).select('id')).length > 0;
  }

  private table() {
    return this.supabase.from('reading_list');
  }
}
