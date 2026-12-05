import { FastifyInstance } from 'fastify';
import { EventHistoryCacheObserver } from '../proxy/events/EventHistoryCacheObserver';

export interface EventRouteDependencies {
  history: EventHistoryCacheObserver;
  corsOrigin: string;
}

const HEARTBEAT_MS = 15_000;

const eventsQuerySchema = {
  type: 'object',
  properties: {
    after: { type: 'integer', minimum: 0, default: 0 },
    source: { type: 'string', maxLength: 50 },
    limit: { type: 'integer', minimum: 1, maximum: 500, default: 500 },
  },
} as const;

export function registerEventRoutes(app: FastifyInstance, { history, corsOrigin }: EventRouteDependencies) {
  app.get<{ Querystring: { after: number; source?: string; limit: number } }>(
    '/events',
    { schema: { querystring: eventsQuerySchema } },
    async (request) => history.list(request.query.after, request.query.source, request.query.limit)
  );

  app.get('/events/stream', (request, reply) => {
    reply.hijack();
    const stream = reply.raw;
    stream.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': corsOrigin,
    });
    stream.write('retry: 2000\n\n');

    const unsubscribe = history.subscribe((event) => {
      stream.write(`id: ${event.id}\nevent: cache\ndata: ${JSON.stringify(event)}\n\n`);
    });
    const heartbeat = setInterval(() => stream.write(': heartbeat\n\n'), HEARTBEAT_MS);

    request.raw.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });
}
