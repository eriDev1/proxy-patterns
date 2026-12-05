import { describe, expect, it } from 'vitest';
import { StatsCacheObserver } from '../../src/proxy/events/StatsCacheObserver';

describe('StatsCacheObserver', () => {
  it('counts hits and coalesced requests as served without fetching', () => {
    const stats = new StatsCacheObserver();
    const base = { source: 'books', key: 'books:', at: 0 };

    stats.notify({ ...base, type: 'MISS' });
    stats.notify({ ...base, type: 'STORE', durationMs: 1_500 });
    stats.notify({ ...base, type: 'COALESCED' });
    stats.notify({ ...base, type: 'HIT' });
    stats.notify({ ...base, type: 'HIT' });

    const snapshot = stats.snapshot('books');
    expect(snapshot.counts.HIT).toBe(2);
    expect(snapshot.hitRatio).toBeCloseTo(0.75);
    expect(snapshot.avgMissMs).toBe(1_500);
  });
});
