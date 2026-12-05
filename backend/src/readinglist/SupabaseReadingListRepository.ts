import { SupabaseClient } from '@supabase/supabase-js';
import { AlreadyInListError } from './AlreadyInListError';
import { IReadingListRepository } from './IReadingListRepository';
import { NewReadingListEntry, ReadingListChanges, ReadingListEntry, ReadingStatus } from './ReadingListEntry';

interface ReadingListRow {
  id: string;
  work_key: string;
  title: string;
  authors: string[];
  cover_url: string | null;
  first_publish_year: number | null;
  status: ReadingStatus;
  rating: number | null;
  added_at: string;
  updated_at: string;
}

const TABLE = 'reading_list';
const UNIQUE_VIOLATION = '23505';

function toEntry(row: ReadingListRow): ReadingListEntry {
  return {
    id: row.id,
    workId: row.work_key,
    title: row.title,
    authors: row.authors,
    coverUrl: row.cover_url ?? undefined,
    firstPublishYear: row.first_publish_year ?? undefined,
    status: row.status,
    rating: row.rating ?? undefined,
    addedAt: row.added_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseReadingListRepository implements IReadingListRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async list(): Promise<ReadingListEntry[]> {
    const { data, error } = await this.supabase.from(TABLE).select('*').order('added_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as ReadingListRow[]).map(toEntry);
  }

  async add(entry: NewReadingListEntry): Promise<ReadingListEntry> {
    const { data, error } = await this.supabase
      .from(TABLE)
      .insert({
        work_key: entry.workId,
        title: entry.title,
        authors: entry.authors,
        cover_url: entry.coverUrl ?? null,
        first_publish_year: entry.firstPublishYear ?? null,
      })
      .select('*')
      .single();
    if (error?.code === UNIQUE_VIOLATION) throw new AlreadyInListError(entry.workId);
    if (error) throw new Error(error.message);
    return toEntry(data as ReadingListRow);
  }

  async update(id: string, changes: ReadingListChanges): Promise<ReadingListEntry | undefined> {
    const { data, error } = await this.supabase
      .from(TABLE)
      .update({ ...changes, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toEntry(data as ReadingListRow) : undefined;
  }

  async remove(id: string): Promise<boolean> {
    const { data, error } = await this.supabase.from(TABLE).delete().eq('id', id).select('id');
    if (error) throw new Error(error.message);
    return data.length > 0;
  }
}
