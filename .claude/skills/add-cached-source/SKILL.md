---
name: add-cached-source
version: 1.0.0
description: "Use when the student wants to put a second slow data source behind the existing CacheProxy, e.g. as a live Open/Closed demo at the defense. Adds a new RealSubject without modifying anything in backend/src/proxy. (proxy-patterns)"
allowed-tools:
  - Bash
  - Read
  - Edit
  - Write
  - Grep
  - Glob
triggers:
  - cache another endpoint
  - add a cached source
  - open closed demo
---

# /add-cached-source: extend without modifying

This skill proves the Open/Closed principle: a new cached source gets added **without touching** any file in `backend/src/proxy/`. If a step seems to require editing `CacheProxy.ts`, stop and tell the user why.

## Step 0: Clarify

Ask for the following, unless already given:
- the namespace (lower-case, used as the cache key prefix, e.g. `authors`)
- what the slow source returns, and from where (a Supabase query or a computed result)
- the query type. It must be a flat object of string, number, boolean, or undefined values, as required by `CacheableQuery` in `backend/src/proxy/cacheKey.ts`.

## Step 1: Create the RealSubject

Create a new feature folder, e.g. `backend/src/authors/`, mirroring `backend/src/catalog/`:
- `AuthorQuery.ts` with the query and result types
- `AuthorDirectoryFetcher.ts`, which `implements IDataFetcher<AuthorQuery, AuthorPage>`, takes `SimulatedLatency` plus its data source, and in `fetch()` awaits `latency.wait()` before reading

No comments. One class per file. `private readonly` constructor params.

## Step 2: Wire it in the composition root

In `backend/src/main.ts`, build a second `new CacheProxy<AuthorQuery, AuthorPage>({ namespace: 'authors', realFetcher: …, store: new InMemoryCacheStore(settings), settings, clock, observers })`, then register a route in a new `backend/src/http/authorRoutes.ts` that depends only on `IDataFetcher`.

## Step 3: Prove it

1. Add `backend/test/authors/AuthorDirectoryFetcher.test.ts`, wrapping the fetcher in a `CacheProxy`, and assert that the second `fetch` does not call the source.
2. Run `cd backend && npm run typecheck && npm test`.
3. Run `git diff --stat backend/src/proxy` and confirm it is **empty**. That empty diff is the Open/Closed evidence to show the professor.

## Output

```
Added cached source: <namespace>
New files: …
Modified: backend/src/main.ts
backend/src/proxy changes: none ✓
Tests: N passed
```
