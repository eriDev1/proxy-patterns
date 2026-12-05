import { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../../shared/HttpError';
import { orThrow } from '../../shared/rows';
import { ReminderRepository } from './ReminderRepository';
import { DueReminder, NewReminder, Reminder, Repeat } from './types';

const COLUMNS = 'id,user_id,message,remind_at,repeat,delivered_at,book:books(work_id,title)';

interface ReminderRow {
  id: string;
  user_id: string;
  message: string;
  remind_at: string;
  repeat: Repeat;
  delivered_at: string | null;
  book: { work_id: string; title: string } | null;
}

function toReminder(row: ReminderRow): DueReminder {
  return {
    id: row.id,
    userId: row.user_id,
    workId: row.book?.work_id,
    title: row.book?.title,
    message: row.message,
    remindAt: row.remind_at,
    repeat: row.repeat,
    deliveredAt: row.delivered_at ?? undefined,
  };
}

export class SupabaseReminderRepository implements ReminderRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async list(userId: string): Promise<Reminder[]> {
    const rows = orThrow(await this.table().select(COLUMNS).eq('user_id', userId).order('remind_at'));
    return rows.map((row) => {
      const { userId: _owner, ...reminder } = toReminder(row as unknown as ReminderRow);
      return reminder;
    });
  }

  async create(userId: string, { workId, message, remindAt, repeat }: NewReminder): Promise<Reminder> {
    const book = workId
      ? orThrow<{ id: string } | null>(
          await this.supabase.from('books').select('id').eq('work_id', workId).maybeSingle()
        )
      : null;
    if (workId && !book) throw new HttpError(404, `Book ${workId} is not in the catalogue`);
    const row = orThrow(
      await this.table()
        .insert({ user_id: userId, book_id: book?.id ?? null, message, remind_at: remindAt, repeat })
        .select(COLUMNS)
        .single()
    );
    const { userId: _owner, ...reminder } = toReminder(row as unknown as ReminderRow);
    return reminder;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    return orThrow(await this.table().delete().eq('id', id).eq('user_id', userId).select('id')).length > 0;
  }

  async due(now: Date, limit: number): Promise<DueReminder[]> {
    const rows = orThrow(
      await this.table()
        .select(COLUMNS)
        .is('delivered_at', null)
        .lte('remind_at', now.toISOString())
        .order('remind_at')
        .limit(limit)
    );
    return rows.map((row) => toReminder(row as unknown as ReminderRow));
  }

  async markDelivered(id: string, at: Date): Promise<void> {
    orThrow(await this.table().update({ delivered_at: at.toISOString() }).eq('id', id).select('id'));
  }

  async reschedule(id: string, remindAt: Date): Promise<void> {
    orThrow(await this.table().update({ remind_at: remindAt.toISOString() }).eq('id', id).select('id'));
  }

  private table() {
    return this.supabase.from('reminders');
  }
}
