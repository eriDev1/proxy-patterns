# Caching Proxy: Design Patterns

University project for *Programimi i Avancuar* (UBT, MSc). A book discovery app (search Open Library, read details, keep a reading list) where every slow read goes through a chain of proxies that implement the same interface:

```
Client → MetricsProxy (edge) → CacheProxy → RateLimitProxy → MetricsProxy (origin) → RealSubject
```

| Proxy role | Code |
|---|---|
| Subject | `backend/src/proxy/IDataFetcher.ts` |
| Caching proxy | `backend/src/proxy/CacheProxy.ts`: TTL, stale-while-revalidate, coalescing, invalidation |
| Protection proxy | `backend/src/proxy/RateLimitProxy.ts`: token bucket |
| Smart-reference proxy | `backend/src/proxy/MetricsProxy.ts`: latency percentiles |
| RealSubjects | `BookCatalogFetcher` (Supabase plus simulated latency), `OpenLibraryFetcher` (search), `OpenLibraryWorkFetcher` (book details) |
| Client | `backend/src/http/bookRoutes.ts`, `backend/src/http/openLibraryRoutes.ts` |

Also included:
- **Swappable eviction:** LRU, LFU or FIFO, chosen at runtime (Strategy pattern).
- **Live events:** pushed to the browser over Server-Sent Events by an observer (Observer pattern).
- **Benchmark:** compares the proxy chain with a direct call to the real fetcher.
- **History in Supabase:** cache events, per-minute metrics, benchmark runs and settings changes are saved by observers.
- **Dashboard:** light and dark themes, with a ⌘K command palette.

## Setup

1. Create a Supabase project. In the SQL Editor, run `backend/supabase/schema.sql`, `backend/supabase/seed.sql` and `backend/supabase/migration_002_reading_list_and_history.sql`.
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
  readinglist/       the user's reading list in Supabase
  history/           observers and store that save events, metrics, runs and settings
  catalog/           books in Supabase (RealSubject + CatalogEditor for writes)
  openlibrary/       openlibrary.org search and book details (RealSubjects)
  benchmark/         seeded workload + concurrent runner
  http/              Fastify routes (books, openlibrary, sources, events + SSE, benchmark)
  shared/            clock, sleep, HTTP client, percentiles, seeded random
backend/test/        mirrors src/

frontend/src/
  routes/            discover, book details, reading list, catalogue, monitor, chain, lab, events, history, benchmark, settings
  features/          books, openlibrary, readinglist, cache, chain, events, history, benchmark, settings, sources
  layout/            app shell, sidebar, top bar, command palette, theme
  ui/                design-system primitives and charts
  lib/               HTTP client and helpers

docs/                project documentation (Word and PDF) and figures
```
