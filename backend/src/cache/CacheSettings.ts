export interface CacheSettingsValues {
  ttlMs: number;
  latencyMs: number;
  maxEntries: number;
}

interface Range {
  min: number;
  max: number;
}

const LIMITS: Record<keyof CacheSettingsValues, Range> = {
  ttlMs: { min: 1_000, max: 600_000 },
  latencyMs: { min: 0, max: 10_000 },
  maxEntries: { min: 1, max: 1_000 },
};

const DEFAULTS: CacheSettingsValues = {
  ttlMs: 30_000,
  latencyMs: 1_500,
  maxEntries: 50,
};

function clamp(value: number, range: Range): number {
  return Math.min(range.max, Math.max(range.min, Math.round(value)));
}

function readNumber(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return raw !== undefined && Number.isFinite(parsed) ? parsed : fallback;
}

export class CacheSettings {
  private values: CacheSettingsValues;

  constructor(initial: CacheSettingsValues = DEFAULTS) {
    this.values = CacheSettings.normalize(initial);
  }

  static fromEnv(env: NodeJS.ProcessEnv): CacheSettings {
    return new CacheSettings({
      ttlMs: readNumber(env.CACHE_TTL_MS, DEFAULTS.ttlMs),
      latencyMs: readNumber(env.SIMULATED_LATENCY_MS, DEFAULTS.latencyMs),
      maxEntries: readNumber(env.CACHE_MAX_ENTRIES, DEFAULTS.maxEntries),
    });
  }

  get ttlMs(): number {
    return this.values.ttlMs;
  }

  get latencyMs(): number {
    return this.values.latencyMs;
  }

  get maxEntries(): number {
    return this.values.maxEntries;
  }

  snapshot(): CacheSettingsValues {
    return { ...this.values };
  }

  update(patch: Partial<CacheSettingsValues>): CacheSettingsValues {
    this.values = CacheSettings.normalize({ ...this.values, ...patch });
    return this.snapshot();
  }

  private static normalize(values: CacheSettingsValues): CacheSettingsValues {
    return {
      ttlMs: clamp(values.ttlMs, LIMITS.ttlMs),
      latencyMs: clamp(values.latencyMs, LIMITS.latencyMs),
      maxEntries: clamp(values.maxEntries, LIMITS.maxEntries),
    };
  }
}
