import { FastifyInstance, FastifyReply } from 'fastify';
import { EVICTION_POLICY_NAMES, EvictionPolicyName } from '../proxy/eviction/IEvictionPolicy';
import { createEvictionPolicy } from '../proxy/eviction/createEvictionPolicy';
import { EventHistoryCacheObserver } from '../proxy/events/EventHistoryCacheObserver';
import { StatsCacheObserver } from '../proxy/events/StatsCacheObserver';
import { SettingsChange } from '../history/HistoryRecords';
import { settingsDiff } from '../history/settingsDiff';
import { ManagedSource } from '../sources/Source';
import { SourceRegistry } from '../sources/SourceRegistry';

export interface SourceRouteDependencies {
  registry: SourceRegistry;
  stats: StatsCacheObserver;
  history: EventHistoryCacheObserver;
  recordSettingsChanges: (changes: SettingsChange[]) => Promise<void>;
}

interface SettingsBody {
  ttlMs?: number;
  maxEntries?: number;
  staleWhileRevalidateMs?: number;
  evictionPolicy?: EvictionPolicyName;
  latencyMs?: number;
  requestsPerSecond?: number;
  burst?: number;
}

interface SourceParams {
  name: string;
}

const settingsBodySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ttlMs: { type: 'integer' },
    maxEntries: { type: 'integer' },
    staleWhileRevalidateMs: { type: 'integer' },
    evictionPolicy: { type: 'string', enum: EVICTION_POLICY_NAMES },
    latencyMs: { type: 'integer' },
    requestsPerSecond: { type: 'integer' },
    burst: { type: 'integer' },
  },
} as const;

function describeSettings(source: ManagedSource) {
  return {
    ...source.cacheSettings.snapshot(),
    evictionPolicy: source.cache.evictionPolicy,
    latencyMs: source.latency ? source.latency.delayMs : null,
    ...source.rateLimit.snapshot(),
  };
}

export function registerSourceRoutes(app: FastifyInstance, dependencies: SourceRouteDependencies) {
  const { registry, stats, history, recordSettingsChanges } = dependencies;

  const describe = (source: ManagedSource) => ({
    name: source.name,
    label: source.label,
    description: source.description,
    layers: source.layers,
    settings: describeSettings(source),
    stats: stats.snapshot(source.name),
    edge: source.edgeMetrics.snapshot(),
    origin: source.originMetrics.snapshot(),
    bucket: source.bucket.snapshot(),
    entries: source.cache.describeEntries().length,
  });

  const withSource = (name: string, reply: FastifyReply, action: (source: ManagedSource) => unknown) => {
    const source = registry.get(name);
    if (!source) {
      return reply.code(404).send({ error: `Unknown source: ${name}` });
    }
    return action(source);
  };

  app.get('/sources', async () => registry.all().map(describe));

  app.get<{ Params: SourceParams }>('/sources/:name', async (request, reply) =>
    withSource(request.params.name, reply, describe)
  );

  app.get<{ Params: SourceParams }>('/sources/:name/entries', async (request, reply) =>
    withSource(request.params.name, reply, (source) => source.cache.describeEntries())
  );

  app.put<{ Params: SourceParams; Body: SettingsBody }>(
    '/sources/:name/settings',
    { schema: { body: settingsBodySchema } },
    async (request, reply) =>
      withSource(request.params.name, reply, async (source) => {
        const before = describeSettings(source);
        const { evictionPolicy, latencyMs, requestsPerSecond, burst, ...cachePatch } = request.body;
        source.cacheSettings.update(cachePatch);
        source.rateLimit.update({ requestsPerSecond, burst });
        if (evictionPolicy && evictionPolicy !== source.cache.evictionPolicy) {
          source.cache.useEvictionPolicy(createEvictionPolicy(evictionPolicy));
        }
        if (latencyMs !== undefined && source.latency) {
          source.latency.setDelay(latencyMs);
        }
        const after = describeSettings(source);
        const changes = settingsDiff(source.name, before, after);
        if (changes.length > 0) {
          await recordSettingsChanges(changes);
        }
        return after;
      })
  );

  app.delete<{ Params: SourceParams }>('/sources/:name/cache', async (request, reply) =>
    withSource(request.params.name, reply, (source) => {
      source.cache.invalidate();
      return reply.code(204).send();
    })
  );

  app.delete<{ Params: SourceParams }>('/sources/:name/stats', async (request, reply) =>
    withSource(request.params.name, reply, (source) => {
      stats.reset(source.name);
      history.reset(source.name);
      source.edgeMetrics.reset();
      source.originMetrics.reset();
      return reply.code(204).send();
    })
  );
}
