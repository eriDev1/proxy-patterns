export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly statusCode: 502 | 504
  ) {
    super(message);
    this.name = 'UpstreamError';
  }
}
