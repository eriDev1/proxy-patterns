import { Clock } from '../Clock';
import { IntervalWorker, WorkerStatus } from './IntervalWorker';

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

export class CacheWarmer extends IntervalWorker {
  constructor(
    private readonly sources: readonly Warmable[],
    clock: Clock,
    private readonly settings: WarmerSettings
  ) {
    super(clock, settings.intervalMs);
  }

  protected work(): number {
    return this.sources.reduce(
      (total, source) => total + source.refreshExpiring(this.settings.aheadMs, this.settings.minHits),
      0
    );
  }

  status(): WarmerStatus & WorkerStatus {
    const status = super.status();
    return { ...this.settings, ...status, prefetched: status.processed };
  }
}
