export class UpstreamError extends Error {
  readonly statusCode = 502;

  constructor(
    readonly url: string,
    readonly upstreamStatus: number
  ) {
    super(`Upstream request failed with status ${upstreamStatus}`);
    this.name = 'UpstreamError';
  }
}
