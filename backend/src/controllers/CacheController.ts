import { FastifyReply, FastifyRequest } from 'fastify';
import { CacheRegistry } from '../cache/CacheRegistry';
import { CacheSettings, CacheSettingsValues } from '../cache/CacheSettings';
import { EventHistoryCacheObserver } from '../cache/events/EventHistoryCacheObserver';
import { StatsCacheObserver } from '../cache/events/StatsCacheObserver';

export class CacheController {
  constructor(
    private readonly registry: CacheRegistry,
    private readonly settings: CacheSettings,
    private readonly stats: StatsCacheObserver,
    private readonly history: EventHistoryCacheObserver
  ) {}

  async overview(_request: FastifyRequest, reply: FastifyReply) {
    reply.send({
      sources: this.registry.sources(),
      settings: this.settings.snapshot(),
      stats: this.stats.snapshot(),
    });
  }

  async events(request: FastifyRequest, reply: FastifyReply) {
    const { after } = request.query as { after?: string };
    const afterId = Number(after ?? 0);
    reply.send(this.history.list(Number.isFinite(afterId) ? afterId : 0));
  }

  async entries(_request: FastifyRequest, reply: FastifyReply) {
    reply.send(this.registry.entries());
  }

  async updateSettings(request: FastifyRequest, reply: FastifyReply) {
    const body = (request.body ?? {}) as Partial<CacheSettingsValues>;
    const patch = this.pickNumbers(body);
    reply.send(this.settings.update(patch));
  }

  async clear(request: FastifyRequest, reply: FastifyReply) {
    const { source } = request.params as { source?: string };
    if (!source) {
      this.registry.invalidateAll();
      reply.code(204).send();
      return;
    }
    if (!this.registry.invalidate(source)) {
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

  private pickNumbers(body: Partial<CacheSettingsValues>): Partial<CacheSettingsValues> {
    const keys: (keyof CacheSettingsValues)[] = ['ttlMs', 'latencyMs', 'maxEntries'];
    const patch: Partial<CacheSettingsValues> = {};
    for (const key of keys) {
      const value = body[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        patch[key] = value;
      }
    }
    return patch;
  }
}
