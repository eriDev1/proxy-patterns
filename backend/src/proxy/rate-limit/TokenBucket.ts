import { IClock } from '../../shared/IClock';
import { RateLimitSettings } from './RateLimitSettings';

export interface TokenBucketSnapshot {
  tokens: number;
  capacity: number;
  refillPerSecond: number;
}

export class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private readonly settings: RateLimitSettings,
    private readonly clock: IClock
  ) {
    this.tokens = settings.burst;
    this.lastRefill = clock.now();
  }

  tryRemoveToken(): boolean {
    this.refill();
    if (this.tokens < 1) {
      return false;
    }
    this.tokens -= 1;
    return true;
  }

  retryAfterMs(): number {
    this.refill();
    const missing = Math.max(0, 1 - this.tokens);
    return Math.ceil((missing / this.settings.requestsPerSecond) * 1000);
  }

  snapshot(): TokenBucketSnapshot {
    this.refill();
    return {
      tokens: Math.floor(this.tokens),
      capacity: this.settings.burst,
      refillPerSecond: this.settings.requestsPerSecond,
    };
  }

  private refill(): void {
    const now = this.clock.now();
    const elapsedSeconds = (now - this.lastRefill) / 1000;
    this.lastRefill = now;
    this.tokens = Math.min(
      this.settings.burst,
      this.tokens + elapsedSeconds * this.settings.requestsPerSecond
    );
  }
}
