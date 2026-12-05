---
name: demo-script
version: 1.0.0
description: "Use when preparing or rehearsing the 5-minute live presentation. Starts backend and frontend, checks they are healthy, and prints a minute-by-minute script for the Cache Lab demo. (proxy-patterns)"
allowed-tools:
  - Bash
  - Read
triggers:
  - prepare the demo
  - start the app for the presentation
  - demo script
---

# /demo-script — 5-minute presentation run

The presentation is **5 minutes plus 5 minutes of questions**. Every second of the demo must show the pattern working.

## Step 0: Preflight

1. Confirm `backend/.env` and `frontend/.env` exist. If either is missing, print `Missing <path>. Copy it from .env.example and fill in the Supabase values.` and stop. Never print secret values.
2. Run `cd backend && npm test`. If anything fails, stop and report it: never demo red tests.

## Step 1: Start both apps

Run in the background:
- `cd backend && npm run dev`, which serves port 4000
- `cd frontend && npm run dev`, which serves port 3000

Poll `curl -s localhost:4000/health` until it returns `{"status":"ok"}`, for at most 30 s.

## Step 2: Recommended demo settings

Tell the user to open **Settings** before presenting:
- Books: TTL 15 s, latency 1500 ms.
- Open Library: leave the defaults.
- Press "Reset stats" and "Clear cache" on both.

Warm up Open Library once (search "design patterns") so its cover images are cached by the browser.

## Step 3: Print the script

```
0:00–0:40  Dashboard: the chain Client → Metrics → Cache → RateLimit → Metrics → Real. Light/dark, ⌘K palette.
0:40–1:30  Cache Lab (books): Fetch "tolkien" gives about 1.5 s and MISS; Fetch again gives about 1 ms and HIT. Burst ×10 shows coalescing.
1:30–2:10  Open Library: a real public API, a first search of 3–9 s, then about 1 ms. The same CacheProxy class: Open/Closed.
2:10–2:50  Proxy Chain: the live counters per layer. "Rate limiting sits behind the cache, so hits never spend tokens."
2:50–3:40  Benchmark → Compare both: about 5× faster on average, about 4.7× throughput, 90 fewer origin calls. Explain why p95 is similar.
3:40–4:20  Settings: switch LRU → FIFO, set SWR 20 s. The Event stream shows STALE → REFRESH and which key EVICT removed.
4:20–5:00  Code and tests: IDataFetcher, CacheProxy.fetch, createSource. Run npm test: 59 green.
```

## Step 4: Shutdown reminder

Remind the user to stop both dev servers after the rehearsal. Background shells keep running otherwise.
