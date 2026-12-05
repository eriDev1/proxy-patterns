import { FastifyPluginAsync } from 'fastify';
import { CACHE_EVENT_TYPES } from '../../kit/events/CacheEvent';
import { EventBus } from '../../kit/events/EventBus';
import { Notifier } from '../../kit/events/Notifier';
import { userOf } from '../auth/authenticate';
import { HistoryRepository } from '../history/HistoryRepository';
import { EventPageQuery } from '../history/types';
import { ReminderNotification } from '../reminders/types';

export interface EventRouteOptions {
  bus: EventBus;
  notifier: Notifier<ReminderNotification>;
  repository: HistoryRepository;
  corsOrigin: string;
}

const HEARTBEAT_MS = 15_000;

const pageSchema = {
  querystring: {
    type: 'object',
    properties: {
      cursor: { type: 'integer', minimum: 1 },
      before: { type: 'integer', minimum: 0 },
      source: { type: 'string', maxLength: 50 },
      type: { type: 'string', enum: CACHE_EVENT_TYPES },
      limit: { type: 'integer', minimum: 1, maximum: 200, default: 100 },
    },
  },
} as const;

const recentSchema = {
  querystring: {
    type: 'object',
    properties: {
      after: { type: 'integer', minimum: 0, default: 0 },
      source: { type: 'string', maxLength: 50 },
      limit: { type: 'integer', minimum: 1, maximum: 500, default: 500 },
    },
  },
} as const;

export const eventRoutes: FastifyPluginAsync<EventRouteOptions> = async (
  app,
  { bus, notifier, repository, corsOrigin }
) => {
  app.get<{ Querystring: EventPageQuery }>('/', { schema: pageSchema }, (request) => repository.events(request.query));

  app.get<{ Querystring: { after: number; source?: string; limit: number } }>(
    '/recent',
    { schema: recentSchema },
    async (request) => bus.recent(request.query.after, request.query.source, request.query.limit)
  );

  app.get('/stream', (request, reply) => {
    reply.hijack();
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Credentials': 'true',
    });
    reply.raw.write('retry: 2000\n\n');
    const unsubscribe = bus.subscribe({
      notify: (event) => reply.raw.write(`id: ${event.id}\nevent: cache\ndata: ${JSON.stringify(event)}\n\n`),
    });
    const stopNotifications = notifier.subscribe(userOf(request).id, (notification) =>
      reply.raw.write(`event: notification\ndata: ${JSON.stringify(notification)}\n\n`)
    );
    const heartbeat = setInterval(() => reply.raw.write(': heartbeat\n\n'), HEARTBEAT_MS);
    request.raw.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      stopNotifications();
    });
  });
};
