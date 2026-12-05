# eLibrary Backend

Library Management System API built with Fastify, TypeScript, and Supabase.

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a new project, then run the SQL in `supabase/schema.sql` in the **SQL Editor** of your Supabase dashboard.

### 2. Create a staff user

In your Supabase dashboard go to **Authentication → Users → Add user**. Fill in email and password, then in the **User metadata** section set:

```json
{ "role": "staff" }
```

Set it in the `app_metadata` field (not `user_metadata`).

**Or use SQL:** create the user in the dashboard first (same email/password), then run [`supabase/promote_staff.sql`](supabase/promote_staff.sql) in the SQL Editor after changing the email in the `where` clause. That sets `raw_app_meta_data.role` to `staff`, which is what the API reads as `app_metadata.role` on the JWT.

### 3. Configure environment variables

```bash
cp .env.example .env
```

Fill in `.env` with your Supabase project values:

| Variable | Where to find it |
|---|---|
| `SUPABASE_URL` | Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → service_role key |
| `SUPABASE_ANON_KEY` | Project Settings → API → anon key |
| `PORT` | Leave as `4000` |

### 4. Install and run

```bash
npm install
npm run dev
```

The API listens on `http://localhost:4000`.

## API endpoints

| Method | Path | Role required | Description |
|---|---|---|---|
| POST | `/auth/signup` | — | Register a new member |
| GET | `/books` | any authenticated | List books (served through the CacheProxy) |
| POST / PUT / DELETE | `/books` | staff | Manage books (invalidates the books cache) |
| GET | `/members` | staff | List members (served through the CacheProxy) |
| POST / PUT / DELETE | `/members` | staff | Manage members (invalidates the members cache) |
| POST | `/borrow`, `/return` | member | Borrow or return a book |
| GET | `/cache` | any authenticated | Settings, stats and cached sources |
| GET | `/cache/events?after=<id>` | any authenticated | Recent cache events |
| GET | `/cache/entries` | any authenticated | Live cache entries with remaining TTL |
| PUT | `/cache/settings` | staff | Update `ttlMs`, `latencyMs`, `maxEntries` |
| DELETE | `/cache`, `/cache/:source` | staff | Invalidate all caches or one source |
| DELETE | `/cache/stats` | staff | Reset statistics and event history |
| GET | `/health` | — | Health check |

All endpoints except `/auth/signup` and `/health` require `Authorization: Bearer <jwt>`.

## Cache configuration

| Variable | Default | Meaning |
|---|---|---|
| `CACHE_TTL_MS` | `30000` | How long an entry stays fresh |
| `SIMULATED_LATENCY_MS` | `1500` | Artificial delay added by the real fetcher |
| `CACHE_MAX_ENTRIES` | `50` | Maximum entries per source before LRU eviction |

## Architecture

```
src/
  app.ts                          composition root
  cache/
    CacheProxy.ts                 Proxy: TTL check, coalescing, invalidation
    InMemoryCacheStore.ts         Map-based store with LRU eviction
    cacheKey.ts                   stable key from sorted query fields
    CacheSettings.ts              runtime TTL / latency / capacity
    CacheRegistry.ts              named caches for the dashboard
    createCacheProxy.ts           factory used by app.ts
    events/                       Observer: logger, stats, history, composite
  infrastructure/
    fetchers/                     RealSubjects with simulated latency
    repositories/                 Supabase repositories
    repositories/invalidating/    Decorators that invalidate after writes
    time/SystemClock.ts           IClock implementation
  domain/interfaces/              IDataFetcher, ICacheInvalidator, IClock, repositories
  usecases/                       one class per operation
  controllers/                    HTTP layer (CacheController for the dashboard)
test/                             vitest specs with a fake clock
```

Patterns used:
- **Proxy:** `CacheProxy`
- **Observer:** cache events (logger, stats, history)
- **Decorator:** invalidating repositories
- **Strategy:** borrowing rules per member type
- **Factory:** `createCacheProxy`
- **Dependency Injection:** everything is wired in `app.ts`
