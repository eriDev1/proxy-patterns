import { FastifyPluginAsync } from 'fastify';
import { DataFetcher } from '../../kit/DataFetcher';
import { SearchPage, SearchQuery, WorkDetails, WorkQuery } from './types';

export interface OpenLibraryRouteOptions {
  search: DataFetcher<SearchQuery, SearchPage>;
  works: DataFetcher<WorkQuery, WorkDetails>;
}

const searchSchema = {
  querystring: {
    type: 'object',
    required: ['q'],
    properties: {
      q: { type: 'string', minLength: 1, maxLength: 100 },
      page: { type: 'integer', minimum: 1, maximum: 100, default: 1 },
    },
  },
} as const;

const workSchema = {
  params: { type: 'object', properties: { workId: { type: 'string', pattern: '^OL[0-9]+W$' } } },
} as const;

export const openLibraryRoutes: FastifyPluginAsync<OpenLibraryRouteOptions> = async (app, { search, works }) => {
  app.get<{ Querystring: { q: string; page: number } }>('/search', { schema: searchSchema }, (request) =>
    search.fetch({ search: request.query.q.trim().toLowerCase(), page: request.query.page })
  );
  app.get<{ Params: WorkQuery }>('/works/:workId', { schema: workSchema }, (request) =>
    works.fetch({ workId: request.params.workId })
  );
};
