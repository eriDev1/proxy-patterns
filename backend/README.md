# Backend

Fastify + TypeScript. The book catalogue is read from Supabase through a `CacheProxy`.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/books?search=&page=&pageSize=` | List books (served through the CacheProxy) |
| POST | `/books` | Add a book `{ title, author, isbn }` (invalidates the cache) |
| DELETE | `/books/:id` | Delete a book (invalidates the cache) |
| GET | `/cache` | Current settings and statistics |
| GET | `/cache/entries` | Live entries with remaining TTL |
| GET | `/cache/events?after=<id>` | Recent cache events, newest first |
| PUT | `/cache/settings` | Update `ttlMs`, `maxEntries`, `latencyMs` |
| DELETE | `/cache` | Invalidate the cache |
| DELETE | `/cache/stats` | Reset statistics and event history |
| GET | `/health` | Health check |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `SUPABASE_URL` | — | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | — | Server-side key (never ship it to the browser) |
| `CACHE_TTL_MS` | `30000` | How long an entry stays fresh |
| `CACHE_MAX_ENTRIES` | `50` | Capacity before LRU eviction |
| `SIMULATED_LATENCY_MS` | `1500` | Delay added by the real fetcher |

## Request flow

```
GET /books ─▶ bookRoutes ─▶ IDataFetcher ─▶ CacheProxy ──hit──▶ InMemoryCacheStore
                                                  │
                                                  └─miss─▶ BookCatalogFetcher ─▶ SimulatedLatency + Supabase
```

## Patterns

- **Proxy:** `CacheProxy` and `BookCatalogFetcher` both implement `IDataFetcher`
- **Observer:** the proxy notifies `LoggerCacheObserver`, `StatsCacheObserver` and `EventHistoryCacheObserver`
- **Dependency Injection:** every object is created in `main.ts` and passed through its constructor
