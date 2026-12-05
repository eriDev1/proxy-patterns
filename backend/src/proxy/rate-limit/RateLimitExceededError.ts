export class RateLimitExceededError extends Error {
  readonly statusCode = 429;

  constructor(
    readonly source: string,
    readonly retryAfterMs: number
  ) {
    super(`Rate limit reached for ${source}. Retry in ${retryAfterMs} ms`);
    this.name = 'RateLimitExceededError';
  }
}
