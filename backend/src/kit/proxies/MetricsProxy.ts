import { FetcherProxy } from '../FetcherProxy';
import { Query } from '../cache/cacheKey';

const CAPACITY = 1_000;

export class MetricsProxy<TQuery extends Query<TQuery>, TResult> extends FetcherProxy<TQuery, TResult> {
  protected readonly definitions = [];
  private samples: number[] = [];
  private calls = 0;
  private failures = 0;

  async fetch(query: TQuery): Promise<TResult> {
    const startedAt = this.context.clock.now();
    let succeeded = false;
    try {
      const result = await this.inner.fetch(query);
      succeeded = true;
      return result;
    } finally {
      this.record(this.context.clock.now() - startedAt, succeeded);
    }
  }

  reset(): void {
    super.reset();
    this.samples = [];
    this.calls = 0;
    this.failures = 0;
  }

  protected stats(): Record<string, number> {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const at = (fraction: number) => sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))] ?? 0;
    const total = sorted.reduce((sum, value) => sum + value, 0);
    return {
      calls: this.calls,
      failures: this.failures,
      avgMs: sorted.length ? total / sorted.length : 0,
      p50Ms: at(0.5),
      p95Ms: at(0.95),
      p99Ms: at(0.99),
    };
  }

  private record(durationMs: number, succeeded: boolean): void {
    this.calls += 1;
    if (!succeeded) this.failures += 1;
    this.samples.push(durationMs);
    if (this.samples.length > CAPACITY) this.samples.shift();
  }
}
