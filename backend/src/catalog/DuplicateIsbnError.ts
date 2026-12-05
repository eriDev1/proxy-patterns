export class DuplicateIsbnError extends Error {
  readonly statusCode = 409;

  constructor(isbn: string) {
    super(`A book with ISBN ${isbn} already exists`);
    this.name = 'DuplicateIsbnError';
  }
}
