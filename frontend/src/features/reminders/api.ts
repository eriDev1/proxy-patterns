import { http } from '#/lib/http'

export type Repeat = 'none' | 'daily'

export interface Reminder {
  id: string
  workId?: string
  title?: string
  message: string
  remindAt: string
  repeat: Repeat
  deliveredAt?: string
}

export interface NewReminder {
  workId?: string
  message: string
  remindAt: string
  repeat: Repeat
}

export interface ReminderNotification {
  id: string
  message: string
  workId?: string
  title?: string
}

export const reminderKeys = { all: ['reminders'] as const }

export const remindersApi = {
  list: () => http.get<Reminder[]>('/reminders'),
  create: (reminder: NewReminder) =>
    http.post<Reminder>('/reminders', reminder),
  remove: (id: string) => http.delete<undefined>(`/reminders/${id}`),
}
