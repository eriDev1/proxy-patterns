import cors from '@fastify/cors';
import Fastify, { FastifyError, FastifyInstance } from 'fastify';
import { DataFetcher } from './kit/DataFetcher';
import { RateLimitError } from './kit/RateLimitError';
import { EventBus } from './kit/events/EventBus';
import { BenchmarkService } from './modules/benchmark/BenchmarkService';
import { benchmarkRoutes } from './modules/benchmark/benchmark.routes';
import { eventRoutes } from './modules/events/events.routes';
import { HistoryRepository } from './modules/history/HistoryRepository';
import { historyRoutes } from './modules/history/history.routes';
import { LibraryService } from './modules/library/LibraryService';
import { libraryRoutes } from './modules/library/library.routes';
import { openLibraryRoutes } from './modules/openlibrary/openlibrary.routes';
import { SearchPage, SearchQuery, WorkDetails, WorkQuery } from './modules/openlibrary/types';
import { SourcesService } from './modules/sources/SourcesService';
import { sourceRoutes } from './modules/sources/sources.routes';

export interface AppDependencies {
  bus: EventBus;
  search: DataFetcher<SearchQuery, SearchPage>;
  works: DataFetcher<WorkQuery, WorkDetails>;
  library: LibraryService;
  sources: SourcesService;
  benchmark: BenchmarkService;
  history: HistoryRepository;
  corsOrigin: string;
  logger?: boolean;
}

export async function buildApp(dependencies: AppDependencies): Promise<FastifyInstance> {
  const { bus, search, works, library, sources, benchmark, history, corsOrigin } = dependencies;
  const app = Fastify({ logger: dependencies.logger ?? false, disableRequestLogging: true });

  await app.register(cors, { origin: corsOrigin, methods: ['GET', 'POST', 'PATCH', 'DELETE'] });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500;
    if (error instanceof RateLimitError) reply.header('Retry-After', Math.ceil(error.retryAfterMs / 1000));
    if (statusCode >= 500) request.log.error(error);
    return reply.code(statusCode).send({ error: error.statusCode ? error.message : 'Internal server error' });
  });

  app.get('/health', async () => ({ status: 'ok' }));
  await app.register(openLibraryRoutes, { prefix: '/openlibrary', search, works });
  await app.register(libraryRoutes, { prefix: '/library', service: library });
  await app.register(sourceRoutes, { prefix: '/sources', service: sources });
  await app.register(eventRoutes, { prefix: '/events', bus, repository: history, corsOrigin });
  await app.register(historyRoutes, { prefix: '/history', repository: history });
  await app.register(benchmarkRoutes, { prefix: '/benchmark', service: benchmark });
  return app;
}
