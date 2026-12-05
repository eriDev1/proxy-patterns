import { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../../shared/HttpError';
import { fromRow, orThrow, toRow } from '../../shared/rows';
import { BookUpdate, LibraryRepository } from './LibraryRepository';
import { LibraryBook, LibraryQuery, NewLibraryBook } from './types';

const UNIQUE_VIOLATION = '23505';

export class SupabaseLibraryRepository implements LibraryRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async list({ status, search }: LibraryQuery): Promise<LibraryBook[]> {
    let query = this.table().select('*').order('added_at', { ascending: false });
    if (status) query = query.eq('status', status);
    if (search) query = query.ilike('title', `%${search}%`);
    return orThrow(await query).map((row) => fromRow<LibraryBook>(row));
  }

  async add(book: NewLibraryBook): Promise<LibraryBook> {
    const result = await this.table().insert(toRow(book)).select('*').single();
    if (result.error?.code === UNIQUE_VIOLATION) throw new HttpError(409, `${book.title} is already in your library`);
    return fromRow(orThrow(result));
  }

  async update(id: string, changes: BookUpdate): Promise<LibraryBook | undefined> {
    const row = { ...toRow(changes), updated_at: new Date().toISOString() };
    const data = orThrow(await this.table().update(row).eq('id', id).select('*').maybeSingle());
    return data ? fromRow(data) : undefined;
  }

  async remove(id: string): Promise<boolean> {
    return orThrow(await this.table().delete().eq('id', id).select('id')).length > 0;
  }

  private table() {
    return this.supabase.from('books');
  }
}
