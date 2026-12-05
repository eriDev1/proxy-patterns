import { describe, expect, it } from 'vitest';
import { settingsDiff } from '../../src/history/settingsDiff';

describe('settingsDiff', () => {
  it('lists only the fields that changed', () => {
    const changes = settingsDiff('books', { ttlMs: 30_000, evictionPolicy: 'lru', latencyMs: null }, { ttlMs: 15_000, evictionPolicy: 'lru', latencyMs: null });

    expect(changes).toEqual([{ source: 'books', field: 'ttlMs', oldValue: '30000', newValue: '15000' }]);
  });
});
