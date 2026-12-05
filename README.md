# Bookshelf · Caching Proxy

University project for *Programimi i Avancuar* (UBT, MSc), by Erind Avdiu and Vedat Aliu.

**The assignment:** a CacheProxy wraps a slow DataFetcher. Responses are cached by query key with a configurable TTL, every hit and miss is logged, and the caller cannot tell the proxy is there.

**The app:** Bookshelf, a small reading app. Search a catalogue of books, open one, and save it to your library as *To read*, *Reading* or *Done*. Every read goes through the caching proxy:

```
first search for "dune"   → MISS → slow database (1.5 s)  → stored in the cache
same search again         → HIT  → answered from memory (~1 ms)
```

The pages under **Under the hood** show the proxy at work: Cache Lab, Proxy Chain, Dashboard, Event log, History and Benchmark.

## How it fits together

- **Supabase** stores the books. Once a day, `pg_cron` imports and refreshes them from the Open Library API.
- **Backend** (Fastify, TypeScript): every read passes through a chain of proxies that share one interface:
  `MetricsProxy → CacheProxy → RateLimitProxy → MetricsProxy → LatencyProxy (sleep) → Supabase`
- **Frontend** (React, TanStack): the app plus the "under the hood" pages, in light and dark themes.

## Run it

1. In the Supabase SQL Editor, run `backend/supabase/schema.sql`.
2. Copy `backend/.env.example` to `backend/.env` and add your Supabase URL and service-role key. Copy `frontend/.env.example` to `frontend/.env`.
3. Start both apps and open http://localhost:3000:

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
| How the chains are built | `backend/src/main.ts` |
| Features (routes → service → repository) | `backend/src/modules/` |
| Database and daily sync | `backend/supabase/schema.sql` |
| Pages | `frontend/src/routes/` |
