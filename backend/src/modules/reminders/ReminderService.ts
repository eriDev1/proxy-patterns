import { Clock } from '../../kit/Clock';
import { HttpError } from '../../shared/HttpError';
import { ReminderRepository } from './ReminderRepository';
import { NewReminder, Reminder } from './types';

export class ReminderService {
  constructor(
    private readonly repository: ReminderRepository,
    private readonly clock: Clock
  ) {}

  list(userId: string): Promise<Reminder[]> {
    return this.repository.list(userId);
  }

  async create(userId: string, reminder: NewReminder): Promise<Reminder> {
    if (Date.parse(reminder.remindAt) <= this.clock.now()) {
      throw new HttpError(400, 'Pick a time in the future');
    }
    return this.repository.create(userId, reminder);
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!(await this.repository.remove(userId, id))) throw new HttpError(404, 'Reminder not found');
  }
}
