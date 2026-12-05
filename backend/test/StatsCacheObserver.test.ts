import { describe, expect, it } from 'vitest';
import { StatsCacheObserver } from '../src/cache/events/StatsCacheObserver';

describe('StatsCacheObserver', () => {
  it('counts coalesced requests as served from cache', () => {
    const stats = new StatsCacheObserver();
    const base = { source: 'books', key: 'books:', at: 0 };

    stats.notify({ ...base, type: 'MISS' });
    stats.notify({ ...base, type: 'STORE', durationMs: 1_500 });
    stats.notify({ ...base, type: 'COALESCED' });
    stats.notify({ ...base, type: 'HIT', durationMs: 0.2 });
    stats.notify({ ...base, type: 'HIT', durationMs: 0.4 });

    const snapshot = stats.snapshot();
    expect(snapshot.hitRatio).toBeCloseTo(0.75);
    expect(snapshot.avgMissMs).toBe(1_500);
    expect(snapshot.avgHitMs).toBeCloseTo(0.3);
  });
});
