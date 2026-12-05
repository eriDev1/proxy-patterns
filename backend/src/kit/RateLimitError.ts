export class RateLimitError extends Error {
  readonly statusCode = 429;

  constructor(
    source: string,
    readonly retryAfterMs: number
  ) {
    super(`Too many requests to ${source}. Retry in ${retryAfterMs} ms.`);
  }
}
