# Caching Proxy: Design Patterns

University project for *Programimi i Avancuar* (UBT, MSc). A **CacheProxy** wraps a slow **DataFetcher** (latency simulated with a sleep), caches responses by query key with a configurable TTL, logs every hit and miss, and is transparent to the caller.

The proxy code is a small reusable kit (`backend/src/kit`). The app around it is a book library. Books live in Supabase: a `pg_cron` job imports and refreshes them from the Open Library API once a day, and the app itself reads only Supabase. Every read goes through a proxy chain:

```
Client → MetricsProxy (edge) → CacheProxy → RateLimitProxy → MetricsProxy (origin) → LatencyProxy → RealSubject
```

| Role | Code |
|---|---|
| Subject | `kit/DataFetcher.ts` |
| Abstract proxy | `kit/FetcherProxy.ts`: shared `describe()`, `configure()`, event emission (Template Method) |
| Caching proxy | `kit/proxies/CacheProxy.ts`: TTL, stale-while-revalidate, request coalescing, invalidation |
| Protection proxy | `kit/proxies/RateLimitProxy.ts`: token bucket |
| Smart reference | `kit/proxies/MetricsProxy.ts`: latency percentiles, used at the edge and at the origin |
| Slow DataFetcher | `kit/proxies/LatencyProxy.ts`: sleeps before the real call |
| RealSubjects | `CatalogSearchFetcher`, `BookDetailsFetcher`, `LibraryFetcher` (all Supabase) |
| Builder | `kit/ProxyChain.ts` |
| Clients | the Fastify routes in `modules/*/*.routes.ts` |

Other patterns: Strategy (`EvictionPolicy` with LRU/LFU/FIFO subclasses), Observer (`EventBus` → logger, SSE, database recorders), Repository (Supabase access behind interfaces).

## Setup

1. Create a Supabase project. In the SQL Editor run `backend/supabase/schema.sql`. It creates the tables, the `cache_key_stats` view and the `pg_cron` job that imports books from the Open Library API once a day (it also runs one import right away).
2. `cp backend/.env.example backend/.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. `cp frontend/.env.example frontend/.env`.
4. Start both apps:

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Open http://localhost:3000.

## Test

```bash
cd backend && npm test
```

## Structure

```
backend/src/
  kit/               reusable proxy kit, no domain code (see kit/README.md)
  modules/           one Fastify plugin per feature: routes → service → repository
    catalog/         catalogue search and book details over Supabase
    library/         reading list: repository, LibraryFetcher, LibraryService
    sources/         describe and configure every proxy chain
    events/          live SSE stream and cursor-paged history
    history/         recorders (observers) and the Supabase history repository
    benchmark/       seeded workload, proxy vs. direct
  shared/            HttpError, Supabase client, row mapping
  app.ts             builds the Fastify app
  main.ts            composition root: builds the three chains and wires everything
backend/supabase/    schema.sql (fresh install) and migrations
backend/test/        kit/ and modules/

frontend/src/
  routes/            discover, book, library, monitor, chain, lab, events, history, benchmark
  features/          library, openlibrary, sources, chain, cache, events, history, benchmark
  layout/  ui/  lib/
```
