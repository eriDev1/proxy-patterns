import { describe, expect, it } from 'vitest';
import { Notifier } from '../../src/kit/events/Notifier';
import { ReminderScheduler } from '../../src/modules/reminders/ReminderScheduler';
import { ReminderService } from '../../src/modules/reminders/ReminderService';
import { ReminderNotification } from '../../src/modules/reminders/types';
import { FakeClock, InMemoryReminders } from '../fakes';

const DAY = 24 * 60 * 60 * 1000;
const at = (ms: number) => new Date(ms).toISOString();

function setup() {
  const clock = new FakeClock();
  clock.advance(Date.parse('2026-12-05T18:00:00Z'));
  const repository = new InMemoryReminders();
  const notifier = new Notifier<ReminderNotification>();
  const received: string[] = [];
  notifier.subscribe('ana', (notification) => received.push(notification.message));
  return {
    clock,
    repository,
    received,
    service: new ReminderService(repository, clock),
    scheduler: new ReminderScheduler(repository, notifier, clock),
  };
}

describe('ReminderScheduler', () => {
  it('delivers due reminders once and moves daily ones to the next day', async () => {
    const { clock, repository, received, service, scheduler } = setup();
    const now = clock.now();
    await service.create('ana', { message: 'Read Dune', remindAt: at(now + 1_000), repeat: 'none' });
    await service.create('ana', { message: 'Daily page', remindAt: at(now + 2_000), repeat: 'daily' });
    await service.create('ana', { message: 'Later', remindAt: at(now + DAY), repeat: 'none' });

    clock.advance(5_000);
    expect(await scheduler.runOnce()).toBe(2);
    expect(await scheduler.runOnce()).toBe(0);

    expect(received).toEqual(['Read Dune', 'Daily page']);
    expect(
      repository.reminders.map((reminder) => [reminder.message, reminder.remindAt, !!reminder.deliveredAt])
    ).toEqual([
      ['Read Dune', at(now + 1_000), true],
      ['Daily page', at(now + 2_000 + DAY), false],
      ['Later', at(now + DAY), false],
    ]);
  });

  it('refuses a reminder in the past', async () => {
    const { clock, service } = setup();

    await expect(
      service.create('ana', { message: 'Too late', remindAt: at(clock.now() - 1), repeat: 'none' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
