import { FastifyInstance } from 'fastify';
import { SimulatedLatency } from '../catalog/SimulatedLatency';
import { CacheSettings } from '../proxy/CacheSettings';
import { IManagedCache } from '../proxy/IManagedCache';
import { EventHistoryCacheObserver } from '../proxy/events/EventHistoryCacheObserver';
import { StatsCacheObserver } from '../proxy/events/StatsCacheObserver';

export interface CacheRouteDependencies {
  cache: IManagedCache;
  settings: CacheSettings;
  latency: SimulatedLatency;
  stats: StatsCacheObserver;
  history: EventHistoryCacheObserver;
}

interface SettingsBody {
  ttlMs?: number;
  maxEntries?: number;
  latencyMs?: number;
}

const settingsBodySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ttlMs: { type: 'integer' },
    maxEntries: { type: 'integer' },
    latencyMs: { type: 'integer' },
  },
} as const;

const eventsQuerySchema = {
  type: 'object',
  properties: { after: { type: 'integer', minimum: 0, default: 0 } },
} as const;

export function registerCacheRoutes(app: FastifyInstance, dependencies: CacheRouteDependencies) {
  const { cache, settings, latency, stats, history } = dependencies;

  const currentSettings = () => ({ ...settings.snapshot(), latencyMs: latency.delayMs });

  app.get('/cache', async () => ({ settings: currentSettings(), stats: stats.snapshot() }));

  app.get('/cache/entries', async () => cache.describeEntries());

  app.get<{ Querystring: { after: number } }>(
    '/cache/events',
    { schema: { querystring: eventsQuerySchema } },
    async (request) => history.list(request.query.after)
  );

  app.put<{ Body: SettingsBody }>(
    '/cache/settings',
    { schema: { body: settingsBodySchema } },
    async (request) => {
      const { latencyMs, ...cachePatch } = request.body;
      settings.update(cachePatch);
      if (latencyMs !== undefined) {
        latency.setDelay(latencyMs);
      }
      return currentSettings();
    }
  );

  app.delete('/cache', async (_request, reply) => {
    cache.invalidate();
    return reply.code(204).send();
  });

  app.delete('/cache/stats', async (_request, reply) => {
    stats.reset();
    history.reset();
    return reply.code(204).send();
  });
}
