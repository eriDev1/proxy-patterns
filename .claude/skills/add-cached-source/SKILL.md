---
name: add-cached-source
version: 1.0.0
description: "Use when the student wants to put a new slow data source behind the existing CacheProxy, e.g. as the live Open/Closed demo at the defense. Adds a RealSubject and wires it without modifying CacheProxy. (proxy-patterns)"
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

# /add-cached-source — extend without modifying

This skill proves the Open/Closed principle: a new cached source gets added **without touching** any file in `backend/src/cache/`. If a step seems to require editing `CacheProxy.ts`, stop and tell the user why.

## Step 0: Clarify

Ask for the following, unless already given:
- the source name (lower-case, used as the key namespace, e.g. `borrows`)
- the existing repository read method to wrap (e.g. `IBorrowRepository.findAll`)
- the query type (it must be a flat object of string, number, boolean, or undefined values, as required by `CacheableQuery`)

## Step 1: Create the RealSubject

Create `backend/src/infrastructure/fetchers/<Name>Fetcher.ts`, mirroring `BookCatalogFetcher.ts`:
- `implements IDataFetcher<TQuery, TResult>`
- constructor takes the repository interface and `SimulatedLatency`
- `fetch()` awaits `latency.wait()`, then delegates

No comments. One class per file. `private readonly` constructor params.

## Step 2: Wire it in the composition root

In `backend/src/app.ts`:
1. `const <name>Source = createCacheProxy('<name>', new <Name>Fetcher(repo, simulatedLatency), cacheInfrastructure);`
2. Pass `<name>Source` to the use case that reads the data, and change that use case's constructor type to `IDataFetcher<…>`.
3. If the source has write paths, add an `Invalidating<Name>Repository` decorator next to the existing ones and give it to the writing use cases.

## Step 3: Prove it

1. Add one test in `backend/test/` that builds the new fetcher with a fake repository and asserts the second `fetch` hits the cache.
2. Run `cd backend && npm run typecheck && npm test`.
3. Run `git diff --stat backend/src/cache` and confirm it is **empty**. That empty diff is the Open/Closed evidence to show the professor.

## Output

```
Added cached source: <name>
New files: …
Modified: backend/src/app.ts, <use case>
backend/src/cache changes: none ✓
Tests: N passed
```
