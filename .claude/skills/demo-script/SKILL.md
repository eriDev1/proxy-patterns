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

Tell the user to set these on the Cache Lab before presenting: **TTL 15 s, latency 1500 ms, max entries 20**. Then click "Reset stats" and "Clear cache".

## Step 3: Print the script

```
0:00–0:40  Problem: a slow data source (Supabase plus simulated latency). Show the request path card.
0:40–1:30  Playground: search "tolkien" and press Fetch. ~1.5 s, MISS. Press Fetch again: a few ms, HIT.
           Point at the chart: an orange bar, then a green one.
1:30–2:15  Transparency: show IDataFetcher. GetAllBooksUseCase receives the proxy and cannot tell.
2:15–3:00  TTL: wait for the entry's bar to drain in "Cached entries". Fetch again: EXPIRED, then MISS.
3:00–3:40  Burst ×10 with an empty cache: 1 MISS and 9 COALESCED. One database call for ten users.
3:40–4:20  Invalidation: add a book on the Catalogue page. The event log shows INVALIDATE and the next fetch is fresh.
4:20–5:00  Design: proxy/ knows nothing about books (generic CacheProxy<TQuery, TResult>),
           Observer for logs/stats/history, everything wired in main.ts. Show the test run: 20 green.
```

## Step 4: Shutdown reminder

Remind the user to stop both dev servers after the rehearsal. Background shells keep running otherwise.
