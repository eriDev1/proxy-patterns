import { DueReminder, NewReminder, Reminder } from './types';

export interface ReminderRepository {
  list(userId: string): Promise<Reminder[]>;
  create(userId: string, reminder: NewReminder): Promise<Reminder>;
  remove(userId: string, id: string): Promise<boolean>;
  due(now: Date, limit: number): Promise<DueReminder[]>;
  markDelivered(id: string, at: Date): Promise<void>;
  reschedule(id: string, remindAt: Date): Promise<void>;
}
