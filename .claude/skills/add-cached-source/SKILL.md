---
name: add-cached-source
version: 2.0.0
description: "Use when the student wants to put a third slow data source behind the existing proxy chain, e.g. as a live Open/Closed demo at the defense. Adds a RealSubject and registers it through createSource without modifying anything in backend/src/proxy. (proxy-patterns)"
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

This skill proves the Open/Closed principle. A new source gets the full chain (edge metrics → cache → rate limit → origin metrics) **without touching** any file in `backend/src/proxy/` or `backend/src/sources/`. If a step seems to need that, stop and explain why to the user.

## Step 0: Clarify

Ask for the following, unless already given:
- the source name (lower-case, used as the cache key namespace)
- what is slow and where it lives (a public API like `openlibrary/`, or a table like `catalog/`)
- the query type. It must be a flat object of string, number, boolean or undefined values, as required by `CacheableQuery` in `backend/src/proxy/cacheKey.ts`.

## Step 1: Create the RealSubject

Mirror `backend/src/openlibrary/`:
- `<Name>Query.ts` with the query and result types
- `<Name>Fetcher.ts` that `implements IDataFetcher<Query, Result>`, with its dependencies injected (for HTTP, take an `HttpGetJson` from `shared/httpGetJson.ts`)

No comments. One class per file.

## Step 2: Register it in the composition root

In `backend/src/main.ts`:
1. Call `const <name> = createSource<Query, Result>({ name, label, description, realFetcher: new <Name>Fetcher(...), cache: { ttlMs }, rateLimit: { requestsPerSecond, burst } }, infrastructure)`.
2. Call `registry.register(<name>)`. The dashboard, Settings, Proxy Chain and event stream pick it up automatically.
3. Add a route file in `backend/src/http/` that depends only on `IDataFetcher`.

## Step 3: Prove it

1. Add `backend/test/<name>/<Name>Fetcher.test.ts` with a fake dependency, plus a `createSource` test asserting that the second fetch does not reach the fake.
2. Run `cd backend && npm run typecheck && npm test`.
3. Run `git diff --stat backend/src/proxy backend/src/sources`, which should be **empty**. That is the Open/Closed evidence to show.

## Output

```
Added cached source: <name>
New files: …
Modified: backend/src/main.ts
proxy/ and sources/ changes: none ✓
Tests: N passed
```
