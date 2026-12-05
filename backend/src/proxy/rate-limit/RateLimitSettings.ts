export interface RateLimitSettingsValues {
  requestsPerSecond: number;
  burst: number;
}

const LIMITS = { min: 1, max: 1_000 };

function clamp(value: number): number {
  return Math.min(LIMITS.max, Math.max(LIMITS.min, Math.round(value)));
}

export class RateLimitSettings {
  private values: RateLimitSettingsValues;

  constructor(initial: RateLimitSettingsValues) {
    this.values = RateLimitSettings.merge(initial, {});
  }

  get requestsPerSecond(): number {
    return this.values.requestsPerSecond;
  }

  get burst(): number {
    return this.values.burst;
  }

  snapshot(): RateLimitSettingsValues {
    return { ...this.values };
  }

  update(patch: Partial<RateLimitSettingsValues>): void {
    this.values = RateLimitSettings.merge(this.values, patch);
  }

  private static merge(
    base: RateLimitSettingsValues,
    patch: Partial<RateLimitSettingsValues>
  ): RateLimitSettingsValues {
    return {
      requestsPerSecond: clamp(patch.requestsPerSecond ?? base.requestsPerSecond),
      burst: clamp(patch.burst ?? base.burst),
    };
  }
}
