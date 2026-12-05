# Bookshelf · Caching Proxy

University project for *Programimi i Avancuar* (UBT, MSc), by Erind Avdiu and Vedat Aliu.

**The assignment:** a CacheProxy wraps a slow DataFetcher. Responses are cached by query key with a configurable TTL, every hit and miss is logged, and the caller cannot tell the proxy is there.

**The app:** Bookshelf, a small reading app. Sign in, search a catalogue of books, open one, and save it to your library as *To read*, *Reading* or *Done*. Free classics can be read in the app page by page, with bookmarks, notes and reminders. Every read goes through the caching proxy:

```
first search for "dune"   → MISS → slow database (1.5 s)  → stored in the cache
same search again         → HIT  → answered from memory (~1 ms)
```

The pages under **Under the hood** show the proxy at work: Cache Lab, Proxy Chain, Dashboard, Event log, History and Benchmark.

## How it fits together

- **Supabase** stores the books. Once a day, `pg_cron` imports and refreshes them from the Open Library API.
- **Backend** (Fastify, TypeScript): every read passes through a chain of proxies that share one interface:
  `AccessProxy → MetricsProxy → CacheProxy → RateLimitProxy → MetricsProxy → LatencyProxy (sleep) → Supabase`
- **Login:** Supabase Auth, login only. The session lives in httpOnly cookies that page JavaScript cannot read; the backend verifies the token on every request (a `Bearer` header works too) and each user sees only their own library. The AccessProxy refuses library reads without an owner, and the owner is part of the cache key.
- **Reader:** the full text of public-domain books comes from Project Gutenberg through its own proxy chain: a real slow origin, cached for a day, rate-limited, and downloaded once even when many people open it at the same time.
- **Reminders:** a second background worker checks due reminders every 15 seconds and notifies the user over the live connection.
- **Cache warmer:** a background worker that refreshes popular entries shortly before they expire, so users get hits instead of misses.
- **Frontend** (React, TanStack): the app plus the "under the hood" pages, in light and dark themes.

## Run it

1. In the Supabase SQL Editor, run `backend/supabase/schema.sql` (an existing database only needs `migration_007_users.sql` and `migration_008_reading.sql`).
2. Copy `backend/.env.example` to `backend/.env` and add your Supabase URL and service-role key. Copy `frontend/.env.example` to `frontend/.env`.
3. Create a login with `cd backend && npm run seed -- <email> <password>`.
4. Start both apps and open http://localhost:3000:

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Run the tests with `cd backend && npm test`.

## Where to look

| What | Where |
|---|---|
| The proxy pattern (reusable, no app code) | `backend/src/kit/` |
| The caching proxy itself | `backend/src/kit/proxies/CacheProxy.ts` |
| Background workers | `backend/src/kit/workers/` and `backend/src/modules/reminders/ReminderScheduler.ts` |
| Reader, bookmarks, reminders | `backend/src/modules/reader/`, `bookmarks/`, `reminders/` |
| Login and the Bearer check | `backend/src/modules/auth/` |
| How the chains are built | `backend/src/main.ts` |
| Features (routes → service → repository) | `backend/src/modules/` |
| Database and daily sync | `backend/supabase/schema.sql` |
| Pages | `frontend/src/routes/` |
