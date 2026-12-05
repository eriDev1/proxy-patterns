import { FastifyReply, FastifyRequest } from 'fastify';
import { CacheRegistry } from '../cache/CacheRegistry';
import { CacheSettings } from '../cache/CacheSettings';
import { EventHistoryCacheObserver } from '../cache/events/EventHistoryCacheObserver';
import { StatsCacheObserver } from '../cache/events/StatsCacheObserver';
import { SimulatedLatency } from '../infrastructure/fetchers/SimulatedLatency';

interface SettingsBody {
  ttlMs?: number;
  maxEntries?: number;
  latencyMs?: number;
}

export const settingsBodySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ttlMs: { type: 'integer' },
    maxEntries: { type: 'integer' },
    latencyMs: { type: 'integer' },
  },
} as const;

export const eventsQuerySchema = {
  type: 'object',
  properties: {
    after: { type: 'integer', minimum: 0, default: 0 },
  },
} as const;

export class CacheController {
  constructor(
    private readonly registry: CacheRegistry,
    private readonly settings: CacheSettings,
    private readonly latency: SimulatedLatency,
    private readonly stats: StatsCacheObserver,
    private readonly history: EventHistoryCacheObserver
  ) {}

  async overview(_request: FastifyRequest, reply: FastifyReply) {
    reply.send({
      sources: this.registry.sources(),
      settings: this.currentSettings(),
      stats: this.stats.snapshot(),
    });
  }

  async events(request: FastifyRequest, reply: FastifyReply) {
    const { after } = request.query as { after: number };
    reply.send(this.history.list(after));
  }

  async entries(_request: FastifyRequest, reply: FastifyReply) {
    reply.send(this.registry.entries());
  }

  async updateSettings(request: FastifyRequest, reply: FastifyReply) {
    const { latencyMs, ...cachePatch } = request.body as SettingsBody;
    this.settings.update(cachePatch);
    if (latencyMs !== undefined) {
      this.latency.setDelay(latencyMs);
    }
    reply.send(this.currentSettings());
  }

  async clear(request: FastifyRequest, reply: FastifyReply) {
    const { source } = request.params as { source?: string };
    if (!source) {
      this.registry.invalidateAll();
    } else if (!this.registry.invalidate(source)) {
      reply.code(404).send({ error: `Unknown cache source: ${source}` });
      return;
    }
    reply.code(204).send();
  }

  async resetStats(_request: FastifyRequest, reply: FastifyReply) {
    this.stats.reset();
    this.history.reset();
    reply.code(204).send();
  }

  private currentSettings() {
    return { ...this.settings.snapshot(), latencyMs: this.latency.delayMs };
  }
}
