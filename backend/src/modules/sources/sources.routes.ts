import { FastifyPluginAsync } from 'fastify';
import { Settings } from '../../kit/FetcherProxy';
import { SourcesService } from './SourcesService';

type NameParams = { name: string };

const layerSchema = {
  params: { type: 'object', properties: { name: { type: 'string' }, index: { type: 'integer', minimum: 0 } } },
  body: {
    type: 'object',
    minProperties: 1,
    additionalProperties: { type: ['number', 'string'] },
  },
} as const;

export const sourceRoutes: FastifyPluginAsync<{ service: SourcesService }> = async (app, { service }) => {
  app.get('/', async () => service.list());

  app.get('/warmer', async () => service.warmerStatus());

  app.get<{ Params: NameParams }>('/:name', async (request) => service.describe(request.params.name));

  app.get<{ Params: NameParams }>('/:name/entries', async (request) => service.entries(request.params.name));

  app.patch<{ Params: NameParams & { index: number }; Body: Settings }>(
    '/:name/layers/:index',
    { schema: layerSchema },
    (request) => service.configure(request.params.name, request.params.index, request.body)
  );

  app.delete<{ Params: NameParams }>('/:name/cache', async (request, reply) => {
    service.clearCache(request.params.name);
    return reply.code(204).send();
  });

  app.delete<{ Params: NameParams }>('/:name/stats', async (request, reply) => {
    service.resetStats(request.params.name);
    return reply.code(204).send();
  });
};
