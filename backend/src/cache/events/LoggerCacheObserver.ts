import { FastifyBaseLogger } from 'fastify';
import { CacheEvent } from './CacheEvent';
import { ICacheObserver } from './ICacheObserver';

export class LoggerCacheObserver implements ICacheObserver {
  constructor(private readonly logger: FastifyBaseLogger) {}

  notify(event: CacheEvent): void {
    const duration = event.durationMs === undefined ? '' : ` (${event.durationMs.toFixed(1)} ms)`;
    this.logger.info(
      { cache: event.type, source: event.source, key: event.key },
      `cache ${event.type} ${event.key}${duration}`
    );
  }
}
