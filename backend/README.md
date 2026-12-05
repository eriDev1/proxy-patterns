# Backend

Fastify + TypeScript. Every data source is served through the same chain of proxies.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/books?search=&page=&pageSize=` | Catalogue page from the books proxy chain |
| POST · DELETE | `/books`, `/books/:id` | Write a book. `CatalogEditor` then invalidates the cache |
| GET | `/openlibrary/search?q=&page=` | openlibrary.org search through its own proxy chain |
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

## Patterns

| Pattern | Where |
|---|---|
| Proxy | Three kinds: caching (`CacheProxy`), protection (`RateLimitProxy`), smart reference (`MetricsProxy`) |
| Composition | `sources/createSource.ts` nests them, because all of them implement `IDataFetcher` |
| Strategy | `proxy/eviction/` (LRU, LFU, FIFO), switchable at runtime |
| Observer | `proxy/events/`: logger, per-source stats, history with live subscribers (SSE) |
| Dependency Injection | Everything is created in `main.ts` |
