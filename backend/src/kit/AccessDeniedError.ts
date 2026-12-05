export class AccessDeniedError extends Error {
  readonly statusCode = 401;

  constructor(source: string) {
    super(`Sign in to read ${source}.`);
  }
}
