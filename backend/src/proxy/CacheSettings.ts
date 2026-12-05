export interface CacheSettingsValues {
  ttlMs: number;
  maxEntries: number;
  staleWhileRevalidateMs: number;
}

interface Range {
  min: number;
  max: number;
}

const DEFAULTS: CacheSettingsValues = { ttlMs: 30_000, maxEntries: 50, staleWhileRevalidateMs: 0 };

const RANGES: Record<keyof CacheSettingsValues, Range> = {
  ttlMs: { min: 1_000, max: 600_000 },
  maxEntries: { min: 1, max: 1_000 },
  staleWhileRevalidateMs: { min: 0, max: 600_000 },
};

function clamp(value: number, range: Range): number {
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

  get staleWhileRevalidateMs(): number {
    return this.values.staleWhileRevalidateMs;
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
      ttlMs: clamp(patch.ttlMs ?? base.ttlMs, RANGES.ttlMs),
      maxEntries: clamp(patch.maxEntries ?? base.maxEntries, RANGES.maxEntries),
      staleWhileRevalidateMs: clamp(
        patch.staleWhileRevalidateMs ?? base.staleWhileRevalidateMs,
        RANGES.staleWhileRevalidateMs
      ),
    };
  }
}
