import { FastifyInstance } from 'fastify';
import { IHistoryStore } from '../history/IHistoryStore';

const metricsQuerySchema = {
  type: 'object',
  required: ['source'],
  properties: {
    source: { type: 'string', maxLength: 50 },
    minutes: { type: 'integer', minimum: 5, maximum: 10_080, default: 60 },
  },
} as const;

const keysQuerySchema = {
  type: 'object',
  required: ['source'],
  properties: {
    source: { type: 'string', maxLength: 50 },
    limit: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
  },
} as const;

const limitQuerySchema = {
  type: 'object',
  properties: { limit: { type: 'integer', minimum: 1, maximum: 200, default: 20 } },
} as const;

const MINUTE_MS = 60_000;

export function registerHistoryRoutes(app: FastifyInstance, store: IHistoryStore) {
  app.get<{ Querystring: { source: string; minutes: number } }>(
    '/history/metrics',
    { schema: { querystring: metricsQuerySchema } },
    async (request) =>
      store.metricsSince(request.query.source, new Date(Date.now() - request.query.minutes * MINUTE_MS))
  );

  app.get<{ Querystring: { source: string; limit: number } }>(
    '/history/keys',
    { schema: { querystring: keysQuerySchema } },
    async (request) => store.topKeys(request.query.source, request.query.limit)
  );

  app.get<{ Querystring: { limit: number } }>(
    '/history/benchmarks',
    { schema: { querystring: limitQuerySchema } },
    async (request) => store.benchmarkRuns(request.query.limit)
  );

  app.get<{ Querystring: { limit: number } }>(
    '/history/settings',
    { schema: { querystring: limitQuerySchema } },
    async (request) => store.settingsChanges(request.query.limit)
  );
}
