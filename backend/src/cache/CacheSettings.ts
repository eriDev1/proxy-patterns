export interface CacheSettingsValues {
  ttlMs: number;
  maxEntries: number;
}

const DEFAULTS: CacheSettingsValues = { ttlMs: 30_000, maxEntries: 50 };
const TTL_RANGE = { min: 1_000, max: 600_000 };
const MAX_ENTRIES_RANGE = { min: 1, max: 1_000 };

function clamp(value: number, range: { min: number; max: number }): number {
  return Math.min(range.max, Math.max(range.min, Math.round(value)));
}

export class CacheSettings {
  private values: CacheSettingsValues;

  constructor(initial: Partial<CacheSettingsValues> = {}) {
    this.values = CacheSettings.merge(DEFAULTS, initial);
  }

  get ttlMs(): number {
    return this.values.ttlMs;
  }

  get maxEntries(): number {
    return this.values.maxEntries;
  }

  snapshot(): CacheSettingsValues {
    return { ...this.values };
  }

  update(patch: Partial<CacheSettingsValues>): void {
    this.values = CacheSettings.merge(this.values, patch);
  }

  private static merge(
    base: CacheSettingsValues,
    patch: Partial<CacheSettingsValues>
  ): CacheSettingsValues {
    return {
      ttlMs: clamp(patch.ttlMs ?? base.ttlMs, TTL_RANGE),
      maxEntries: clamp(patch.maxEntries ?? base.maxEntries, MAX_ENTRIES_RANGE),
    };
  }
}
