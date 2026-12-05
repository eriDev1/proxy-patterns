import { CacheEvent } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export interface CacheStats {
  hits: number;
  misses: number;
  coalesced: number;
  expired: number;
  evictions: number;
  invalidations: number;
  hitRatio: number;
  avgHitMs: number;
  avgMissMs: number;
}

class RunningAverage {
  private count = 0;
  private sum = 0;

  add(value: number): void {
    this.count += 1;
    this.sum += value;
  }

  get value(): number {
    return this.count === 0 ? 0 : this.sum / this.count;
  }
}

export class StatsCacheObserver implements ICacheObserver {
  private hits = 0;
  private misses = 0;
  private coalesced = 0;
  private expired = 0;
  private evictions = 0;
  private invalidations = 0;
  private hitLatency = new RunningAverage();
  private missLatency = new RunningAverage();

  notify(event: CacheEvent): void {
    switch (event.type) {
      case 'HIT':
        this.hits += 1;
        this.hitLatency.add(event.durationMs ?? 0);
        break;
      case 'MISS':
        this.misses += 1;
        break;
      case 'STORE':
        this.missLatency.add(event.durationMs ?? 0);
        break;
      case 'COALESCED':
        this.coalesced += 1;
        break;
      case 'EXPIRED':
        this.expired += 1;
        break;
      case 'EVICT':
        this.evictions += 1;
        break;
      case 'INVALIDATE':
        this.invalidations += 1;
        break;
    }
  }

  snapshot(): CacheStats {
    const served = this.hits + this.coalesced;
    const total = served + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      coalesced: this.coalesced,
      expired: this.expired,
      evictions: this.evictions,
      invalidations: this.invalidations,
      hitRatio: total === 0 ? 0 : served / total,
      avgHitMs: this.hitLatency.value,
      avgMissMs: this.missLatency.value,
    };
  }

  reset(): void {
    this.hits = 0;
    this.misses = 0;
    this.coalesced = 0;
    this.expired = 0;
    this.evictions = 0;
    this.invalidations = 0;
    this.hitLatency = new RunningAverage();
    this.missLatency = new RunningAverage();
  }
}
