---
name: explain-code
version: 1.0.0
description: "Use when the student wants a file, class, or flow in this Caching Proxy project explained so they can defend it orally. Maps every piece to its design-pattern role. (proxy-patterns)"
allowed-tools:
  - Read
  - Grep
  - Glob
triggers:
  - explain this file
  - how does the cache work
  - walk me through
  - what does this class do
---

# /explain-code — defense-ready walkthroughs

The student must explain every line of this project to a professor without notes. Your job is to make that possible. Never edit code from this skill.

## Step 0: Resolve the target

1. If the user named a file, class, or route, locate it with Glob/Grep.
2. If they named a concept ("TTL", "coalescing", "transparency", "invalidation"), map it to code using the table below and read those files.
3. If nothing was named, default to the request path: `backend/src/main.ts` → `sources/createSource.ts` → `proxy/MetricsProxy.ts` → `proxy/CacheProxy.ts` → `proxy/RateLimitProxy.ts` → `catalog/BookCatalogFetcher.ts`.

| Concept | Files |
|---|---|
| Subject | `backend/src/proxy/IDataFetcher.ts` |
| RealSubjects | `backend/src/catalog/BookCatalogFetcher.ts` (+ `SimulatedLatency.ts`), `backend/src/openlibrary/OpenLibraryFetcher.ts` |
| Caching proxy | `backend/src/proxy/CacheProxy.ts` (TTL, stale-while-revalidate, coalescing, generation guard) |
| Protection proxy | `backend/src/proxy/RateLimitProxy.ts`, `backend/src/proxy/rate-limit/TokenBucket.ts` |
| Smart-reference proxy | `backend/src/proxy/MetricsProxy.ts`, `backend/src/proxy/metrics/LatencyRecorder.ts` |
| Chain composition | `backend/src/sources/createSource.ts` |
| Cache key | `backend/src/proxy/cacheKey.ts` |
| Eviction (Strategy) | `backend/src/proxy/eviction/*`, `backend/src/proxy/store/InMemoryCacheStore.ts` |
| Logging / stats / SSE (Observer) | `backend/src/proxy/events/*`, `backend/src/http/eventRoutes.ts` |
| Invalidation | `backend/src/catalog/CatalogEditor.ts` |
| Benchmark | `backend/src/benchmark/*`, `backend/src/http/benchmarkRoutes.ts` |
| Wiring | `backend/src/main.ts` |
| Proof | `backend/test/**` (59 tests) |
| UI | `frontend/src/routes/*`, `frontend/src/features/*`, `frontend/src/layout/*` |

> **STOP.** Read every file you will explain before saying anything about it. Do not work from memory: the code is the source of truth.

## Step 1: Explain in three layers

Write each layer as its own short section:

1. **One sentence.** What the file is for, in plain words a non-programmer would follow.
2. **Pattern role.** Which role it plays (Subject / RealSubject / Subject / RealSubject / Proxy / Client / Observer / Composition Root) and which SOLID principle it demonstrates. Name the principle only if the code actually shows it.
3. **Line by line.** Walk through each method in execution order. Cite `path:line`. For each branch, say *why* it exists, e.g. "the generation check stops a slow response that started before an invalidation from writing stale data back".

## Step 2: Anticipate the professor

End with **"Likely questions"**: 3 questions an examiner would ask about this exact code, each with a 2–3 sentence model answer in simple language. Prefer "why" questions over "what" questions.

## Rules

- Use simple English. If the student writes in Albanian, answer in Albanian and keep technical terms (cache, proxy, TTL, hit, miss) in English.
- Never invent behaviour. If unsure, say "let me check" and Read again.
- No code comments are allowed in this repo, so never suggest adding comments as an explanation aid.
