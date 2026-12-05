import { FastifyPluginAsync } from 'fastify';
import { HistoryRepository } from './HistoryRepository';

const MINUTE_MS = 60_000;

const sourceQuery = (extra: object) => ({
  querystring: {
    type: 'object',
    required: ['source'],
    properties: { source: { type: 'string', maxLength: 50 }, ...extra },
  },
});

const limitQuery = {
  querystring: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 200, default: 20 } } },
};

export const historyRoutes: FastifyPluginAsync<{ repository: HistoryRepository }> = async (app, { repository }) => {
  app.get<{ Querystring: { source: string; minutes: number } }>(
    '/metrics',
    { schema: sourceQuery({ minutes: { type: 'integer', minimum: 5, maximum: 10_080, default: 60 } }) },
    (request) => repository.metricsSince(request.query.source, new Date(Date.now() - request.query.minutes * MINUTE_MS))
  );

  app.get<{ Querystring: { source: string; limit: number } }>(
    '/keys',
    { schema: sourceQuery({ limit: { type: 'integer', minimum: 1, maximum: 100, default: 10 } }) },
    (request) => repository.topKeys(request.query.source, request.query.limit)
  );

  app.get<{ Querystring: { limit: number } }>('/benchmarks', { schema: limitQuery }, (request) =>
    repository.benchmarkRuns(request.query.limit)
  );

  app.get<{ Querystring: { limit: number } }>('/settings', { schema: limitQuery }, (request) =>
    repository.settingsChanges(request.query.limit)
  );
};
