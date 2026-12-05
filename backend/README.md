# Backend

Fastify + TypeScript. `npm run dev` (port 4000), `npm test`, `npm run typecheck`.

## API

| Method | Route | What it does |
|---|---|---|
| GET | `/catalog/search?q=&page=` | Catalogue search through the `catalog` chain |
| GET | `/catalog/books/:workId` | One book through the `book` chain |
| GET | `/library?status=` | Your reading list through the `library` chain |
| POST · PATCH · DELETE | `/library`, `/library/:id` | Add a catalogue book, change status or rating, remove; every write invalidates the cache |
| GET | `/sources`, `/sources/:name`, `/sources/:name/entries` | Every chain, described layer by layer |
| PATCH | `/sources/:name/layers/:index` | Change any layer's settings; changes are saved in `settings_history` |
| DELETE | `/sources/:name/cache`, `/sources/:name/stats` | Clear the cache, reset counters |
| GET | `/events/stream` | Live cache events (Server-Sent Events) |
| GET | `/events/recent?after=` | Recent events kept in memory |
| GET | `/events?cursor=&before=&source=&type=&limit=` | Saved events, cursor-paged by id |
| GET | `/history/metrics`, `/history/keys`, `/history/benchmarks`, `/history/settings` | Saved statistics |
| POST | `/benchmark` | Same seeded workload through the chain or directly against the slow origin |

## Database

`supabase/schema.sql` creates everything. For an existing database, run the migrations in order.

| Object | Written by |
|---|---|
| `books` | `sync_books_from_open_library()`: pg_cron, daily at 03:00, imports every topic in `sync_topics` and fills in descriptions |
| `sync_topics` | you: one Open Library search per row |
| `reading_list` | library routes |
| `cache_events` | `EventRecorder`, batched every 5 s |
| `cache_metrics` | `MinuteMetricsRecorder`, one row per source and minute |
| `benchmark_runs` | `BenchmarkService` |
| `settings_history` | `SourcesService` |
| `cache_key_stats` (view) | grouped from `cache_events` |
