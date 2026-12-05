export const REPEATS = ['none', 'daily'] as const;

export type Repeat = (typeof REPEATS)[number];

export interface Reminder {
  id: string;
  workId?: string;
  title?: string;
  message: string;
  remindAt: string;
  repeat: Repeat;
  deliveredAt?: string;
}

export interface DueReminder extends Reminder {
  userId: string;
}

export interface NewReminder {
  workId?: string;
  message: string;
  remindAt: string;
  repeat: Repeat;
}

export interface ReminderNotification {
  id: string;
  message: string;
  workId?: string;
  title?: string;
}
