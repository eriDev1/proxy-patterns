# Backend

Fastify + TypeScript. Every data source is served through the same chain of proxies.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/books?search=&page=&pageSize=` | Catalogue page from the books proxy chain |
| POST · DELETE | `/books`, `/books/:id` | Write a book. `CatalogEditor` then invalidates the cache |
| GET | `/openlibrary/search?q=&page=` | openlibrary.org search through its own proxy chain |
| GET | `/works/:workId` | Book details (work + authors) through a third proxy chain |
| GET · POST · PATCH · DELETE | `/reading-list`, `/reading-list/:id` | The user's reading list (status, rating) |
| GET | `/history/metrics`, `/history/keys`, `/history/benchmarks`, `/history/settings` | Saved per-minute metrics, per-key statistics, benchmark runs, settings changes |
| GET | `/sources`, `/sources/:name` | Settings, stats, edge and origin latency, rate-limit state |
| GET | `/sources/:name/entries` | Live cache entries (fresh or stale) |
| PUT | `/sources/:name/settings` | `ttlMs`, `maxEntries`, `staleWhileRevalidateMs`, `evictionPolicy`, `latencyMs`, `requestsPerSecond`, `burst` |
| DELETE | `/sources/:name/cache`, `/sources/:name/stats` | Invalidate the cache, or reset the stats |
| GET | `/events?after=&source=&limit=` | Recent cache events |
| GET | `/events/stream` | The same events, live, over Server-Sent Events |
| POST | `/benchmark` | `{ mode: 'proxy' \| 'direct', requests, concurrency, uniqueQueries, distribution, seed }` |
| GET | `/health` | Health check |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | — | Supabase project (server-side only) |
| `CACHE_TTL_MS` | `30000` | Books cache TTL |
| `CACHE_MAX_ENTRIES` | `50` | Books cache capacity |
| `SIMULATED_LATENCY_MS` | `1500` | Extra delay in the books RealSubject |

Open Library uses TTL 60 s and is rate-limited to 3 requests per second with a burst of 5, to be polite to the public API.

## Database

Run `supabase/schema.sql`, `supabase/seed.sql` and `supabase/migration_002_reading_list_and_history.sql` in the Supabase SQL Editor.

| Table | Written by | Contents |
|---|---|---|
| `books` | `CatalogEditor` | The seeded catalogue |
| `reading_list` | reading list routes | Saved Open Library works with status and rating |
| `cache_events` | `CacheEventRecorder` (observer, batched every 5 s) | Every proxy decision: HIT, MISS, STORE, … |
| `cache_metrics` | `MinuteMetricsObserver` (observer, upsert per minute) | Requests, hits, misses, stale, coalesced, throttled per source and minute |
| `benchmark_runs` | benchmark route | Every benchmark result |
| `settings_history` | settings route | Every changed setting with old and new value |
| `cache_key_stats` (view) | — | Requests, cache share and average miss time per key |

## Patterns

| Pattern | Where |
|---|---|
| Proxy | Three kinds: caching (`CacheProxy`), protection (`RateLimitProxy`), smart reference (`MetricsProxy`) |
| Composition | `sources/createSource.ts` nests them, because all of them implement `IDataFetcher` |
| Strategy | `proxy/eviction/` (LRU, LFU, FIFO), switchable at runtime |
| Observer | `proxy/events/`: logger, per-source stats, history with live subscribers (SSE) |
| Dependency Injection | Everything is created in `main.ts` |
