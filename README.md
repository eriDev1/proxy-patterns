# Caching Proxy: Design Patterns

A study of the **Proxy pattern**, built as a full dashboard. Every request to a slow data source passes through a chain of proxies that all implement the same interface:

```
Client → MetricsProxy (edge) → CacheProxy → RateLimitProxy → MetricsProxy (origin) → RealSubject
```

| Proxy role | Code |
|---|---|
| Subject | `backend/src/proxy/IDataFetcher.ts` |
| Caching proxy | `backend/src/proxy/CacheProxy.ts`: TTL, stale-while-revalidate, coalescing, invalidation |
| Protection proxy | `backend/src/proxy/RateLimitProxy.ts`: token bucket |
| Smart-reference proxy | `backend/src/proxy/MetricsProxy.ts`: latency percentiles |
| RealSubjects | `backend/src/catalog/BookCatalogFetcher.ts` (Supabase plus simulated latency), `backend/src/openlibrary/OpenLibraryFetcher.ts` (openlibrary.org) |
| Client | `backend/src/http/bookRoutes.ts`, `backend/src/http/openLibraryRoutes.ts` |

Other features:
- **Swappable eviction:** LRU, LFU or FIFO, chosen at runtime (Strategy pattern).
- **Live events:** pushed to the browser over Server-Sent Events by an observer (Observer pattern).
- **Benchmark:** compares the proxy chain with a direct call to the real fetcher.
- **Dashboard:** light and dark themes, with a ⌘K command palette.

## Setup

1. Create a Supabase project. In the SQL Editor, run `backend/supabase/schema.sql`, then `backend/supabase/seed.sql`.
2. `cp backend/.env.example backend/.env`, then fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. `cp frontend/.env.example frontend/.env`.
4. Install and start both apps:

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
  main.ts            composition root
  proxy/             the pattern, independent of any domain
    IDataFetcher.ts, CacheProxy.ts, RateLimitProxy.ts, MetricsProxy.ts, cacheKey.ts, CacheSettings.ts
    store/  eviction/  rate-limit/  metrics/  events/
  sources/           createSource builds one proxy chain per data source, SourceRegistry
  catalog/           books in Supabase (RealSubject + CatalogEditor for writes)
  openlibrary/       openlibrary.org search (RealSubject)
  benchmark/         seeded workload + concurrent runner
  http/              Fastify routes (books, openlibrary, sources, events + SSE, benchmark)
  shared/            clock, sleep, HTTP client, percentiles, seeded random
backend/test/        mirrors src/

frontend/src/
  routes/            dashboard, lab, chain, benchmark, books, openlibrary, events, settings
  features/          cache, chain, benchmark, books, openlibrary, events, settings, sources
  layout/            app shell, sidebar, top bar, command palette, theme
  ui/                design-system primitives and charts
  lib/               HTTP client and helpers

docs/                Word documentation, figures and its generator
```
