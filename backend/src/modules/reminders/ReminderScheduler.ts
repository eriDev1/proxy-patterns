import { Clock } from '../../kit/Clock';
import { Notifier } from '../../kit/events/Notifier';
import { IntervalWorker } from '../../kit/workers/IntervalWorker';
import { ReminderRepository } from './ReminderRepository';
import { DueReminder, ReminderNotification } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 50;

export class ReminderScheduler extends IntervalWorker {
  constructor(
    private readonly repository: ReminderRepository,
    private readonly notifier: Notifier<ReminderNotification>,
    clock: Clock,
    intervalMs = 15_000
  ) {
    super(clock, intervalMs);
  }

  protected async work(): Promise<number> {
    const now = this.clock.now();
    const due = await this.repository.due(new Date(now), BATCH);
    for (const reminder of due) await this.deliver(reminder, now);
    return due.length;
  }

  private async deliver(reminder: DueReminder, now: number): Promise<void> {
    const { id, userId, message, workId, title } = reminder;
    this.notifier.notify(userId, { id, message, workId, title });
    if (reminder.repeat === 'daily') {
      let next = Date.parse(reminder.remindAt) + DAY_MS;
      while (next <= now) next += DAY_MS;
      await this.repository.reschedule(id, new Date(next));
    } else {
      await this.repository.markDelivered(id, new Date(now));
    }
  }
}
