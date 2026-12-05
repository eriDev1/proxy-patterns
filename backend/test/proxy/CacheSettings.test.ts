import { describe, expect, it } from 'vitest';
import { CacheSettings } from '../../src/proxy/CacheSettings';

describe('CacheSettings', () => {
  it('falls back to defaults for missing values', () => {
    const settings = new CacheSettings({ ttlMs: undefined, maxEntries: 5 });

    expect(settings.snapshot()).toEqual({ ttlMs: 30_000, maxEntries: 5, staleWhileRevalidateMs: 0 });
  });

  it('clamps values into a safe range', () => {
    const settings = new CacheSettings();
    settings.update({ ttlMs: 10, maxEntries: 0, staleWhileRevalidateMs: -5 });

    expect(settings.snapshot()).toEqual({ ttlMs: 1_000, maxEntries: 1, staleWhileRevalidateMs: 0 });
  });
});
