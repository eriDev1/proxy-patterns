# Caching Proxy: Design Patterns

A `CacheProxy` placed in front of a deliberately slow book catalogue. Responses are cached by query key with a configurable TTL. Hits and misses are logged, and the caller cannot tell the proxy is there.

| Proxy role | Code |
|---|---|
| Subject | `backend/src/proxy/IDataFetcher.ts` |
| RealSubject | `backend/src/catalog/BookCatalogFetcher.ts` (Supabase + simulated latency) |
| Proxy | `backend/src/proxy/CacheProxy.ts` |
| Client | `backend/src/http/bookRoutes.ts` (depends only on `IDataFetcher`) |

Beyond the assignment, the project also has:
- LRU eviction
- request coalescing for concurrent misses
- invalidation after writes
- observers for logs, stats and history
- a live **Cache Lab** dashboard

## Setup

1. Create a Supabase project. In the SQL Editor, run `backend/supabase/schema.sql`, then `backend/supabase/seed.sql`.
2. `cp backend/.env.example backend/.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. `cp frontend/.env.example frontend/.env`.
4. Start the apps:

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
  main.ts                 composition root: builds and wires every object
  proxy/                  the pattern itself, independent of books
    IDataFetcher.ts       Subject
    CacheProxy.ts         Proxy: TTL, coalescing, invalidation
    cacheKey.ts           stable key from sorted query fields
    CacheSettings.ts      TTL and capacity, changeable at runtime
    store/                ICacheStore + InMemoryCacheStore (LRU)
    events/               CacheEvent + observers (logger, stats, history)
  catalog/                the slow RealSubject and the book domain
  http/                   Fastify routes for books and the cache dashboard
  shared/                 clock, sleep, env parsing
backend/test/             mirrors src/: proxy, catalog, http

frontend/src/
  routes/                 / (Cache Lab) and /books (Catalogue)
  features/cache/         dashboard API, hooks, components
  features/books/         catalogue API, hooks, components
  ui/                     design-system primitives
  layout/                 navigation and providers
  lib/                    HTTP client, formatting, timing helpers
```
