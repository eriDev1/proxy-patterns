import { Clock } from '../Clock';

export interface Warmable {
  readonly name: string;
  refreshExpiring(withinMs: number, minHits: number): number;
}

export interface WarmerSettings {
  intervalMs: number;
  aheadMs: number;
  minHits: number;
}

export interface WarmerStatus extends WarmerSettings {
  runs: number;
  prefetched: number;
  lastRunAt?: number;
}

export class CacheWarmer {
  private timer?: ReturnType<typeof setInterval>;
  private runs = 0;
  private prefetched = 0;
  private lastRunAt?: number;

  constructor(
    private readonly sources: readonly Warmable[],
    private readonly clock: Clock,
    private readonly settings: WarmerSettings
  ) {}

  start(): void {
    this.stop();
    this.timer = setInterval(() => this.runOnce(), this.settings.intervalMs);
    this.timer.unref();
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  runOnce(): number {
    const prefetched = this.sources.reduce(
      (total, source) => total + source.refreshExpiring(this.settings.aheadMs, this.settings.minHits),
      0
    );
    this.runs += 1;
    this.prefetched += prefetched;
    this.lastRunAt = this.clock.now();
    return prefetched;
  }

  status(): WarmerStatus {
    return { ...this.settings, runs: this.runs, prefetched: this.prefetched, lastRunAt: this.lastRunAt };
  }
}
