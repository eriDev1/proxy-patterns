import { describe, expect, it } from 'vitest';
import { Notifier } from '../../src/kit/events/Notifier';

describe('Notifier', () => {
  it('delivers only to the recipient and stops after unsubscribe', () => {
    const notifier = new Notifier<string>();
    const ana: string[] = [];
    const ben: string[] = [];
    const stop = notifier.subscribe('ana', (message) => ana.push(message));
    notifier.subscribe('ben', (message) => ben.push(message));

    notifier.notify('ana', 'read chapter 2');
    stop();
    const delivered = notifier.notify('ana', 'too late');

    expect([ana, ben, delivered]).toEqual([['read chapter 2'], [], 0]);
  });
});
