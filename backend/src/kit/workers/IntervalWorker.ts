import { Clock } from '../Clock';

export interface WorkerStatus {
  intervalMs: number;
  runs: number;
  processed: number;
  lastRunAt?: number;
}

export abstract class IntervalWorker {
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  private runs = 0;
  private processed = 0;
  private lastRunAt?: number;

  constructor(
    protected readonly clock: Clock,
    readonly intervalMs: number
  ) {}

  protected abstract work(): Promise<number> | number;

  start(onError: (error: unknown) => void = () => undefined): void {
    this.stop();
    this.timer = setInterval(() => this.runOnce().catch(onError), this.intervalMs);
    this.timer.unref();
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  async runOnce(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      const processed = await this.work();
      this.processed += processed;
      return processed;
    } finally {
      this.runs += 1;
      this.lastRunAt = this.clock.now();
      this.running = false;
    }
  }

  status(): WorkerStatus {
    return { intervalMs: this.intervalMs, runs: this.runs, processed: this.processed, lastRunAt: this.lastRunAt };
  }
}
