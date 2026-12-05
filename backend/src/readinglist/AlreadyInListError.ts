export class AlreadyInListError extends Error {
  readonly statusCode = 409;

  constructor(workId: string) {
    super(`${workId} is already in the reading list`);
    this.name = 'AlreadyInListError';
  }
}
