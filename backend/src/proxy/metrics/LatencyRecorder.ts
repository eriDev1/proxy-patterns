import { LatencySummary, summarizeLatencies } from '../../shared/LatencySummary';

export interface LatencyRecorderSnapshot extends LatencySummary {
  calls: number;
  failures: number;
}

export class LatencyRecorder {
  private samples: number[] = [];
  private calls = 0;
  private failures = 0;

  constructor(private readonly capacity = 1_000) {}

  record(durationMs: number, succeeded: boolean): void {
    this.calls += 1;
    if (!succeeded) {
      this.failures += 1;
    }
    this.samples.push(durationMs);
    if (this.samples.length > this.capacity) {
      this.samples.shift();
    }
  }

  get totalCalls(): number {
    return this.calls;
  }

  snapshot(): LatencyRecorderSnapshot {
    return { ...summarizeLatencies(this.samples), calls: this.calls, failures: this.failures };
  }

  reset(): void {
    this.samples = [];
    this.calls = 0;
    this.failures = 0;
  }
}
