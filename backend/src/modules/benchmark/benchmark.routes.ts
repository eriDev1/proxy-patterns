import { FastifyPluginAsync } from 'fastify';
import { BenchmarkOptions, BenchmarkService } from './BenchmarkService';

const runSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    properties: {
      mode: { type: 'string', enum: ['proxy', 'direct'], default: 'proxy' },
      requests: { type: 'integer', minimum: 10, maximum: 500, default: 100 },
      concurrency: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      uniqueQueries: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
      distribution: { type: 'string', enum: ['zipf', 'uniform'], default: 'zipf' },
      seed: { type: 'integer', minimum: 0, default: 42 },
      coldStart: { type: 'boolean', default: true },
    },
  },
} as const;

export const benchmarkRoutes: FastifyPluginAsync<{ service: BenchmarkService }> = async (app, { service }) => {
  app.post<{ Body: BenchmarkOptions }>('/', { schema: runSchema }, (request) => service.run(request.body));
};
