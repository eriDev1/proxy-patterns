import { FastifyInstance } from 'fastify';
import { OpenLibraryPage, OpenLibraryQuery } from '../openlibrary/OpenLibraryQuery';
import { IDataFetcher } from '../proxy/IDataFetcher';

const searchQuerySchema = {
  type: 'object',
  required: ['q'],
  properties: {
    q: { type: 'string', minLength: 1, maxLength: 100 },
    page: { type: 'integer', minimum: 1, maximum: 20, default: 1 },
  },
} as const;

export function registerOpenLibraryRoutes(
  app: FastifyInstance,
  catalog: IDataFetcher<OpenLibraryQuery, OpenLibraryPage>
) {
  app.get<{ Querystring: { q: string; page: number } }>(
    '/openlibrary/search',
    { schema: { querystring: searchQuerySchema } },
    (request) => catalog.fetch({ search: request.query.q.trim().toLowerCase(), page: request.query.page })
  );
}
