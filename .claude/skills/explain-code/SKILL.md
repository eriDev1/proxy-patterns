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
3. If nothing was named, default to the request path: `backend/src/app.ts` → `usecases/GetAllBooksUseCase.ts` → `cache/CacheProxy.ts` → `infrastructure/fetchers/BookCatalogFetcher.ts`.

| Concept | Files |
|---|---|
| Subject | `backend/src/domain/interfaces/IDataFetcher.ts` |
| RealSubject | `backend/src/infrastructure/fetchers/BookCatalogFetcher.ts`, `MemberDirectoryFetcher.ts`, `SimulatedLatency.ts` |
| Proxy | `backend/src/cache/CacheProxy.ts` |
| Cache key | `backend/src/cache/QueryKeyStrategy.ts` |
| TTL + LRU | `backend/src/cache/InMemoryCacheStore.ts`, `CacheSettings.ts` |
| Hit/miss logging | `backend/src/cache/events/*` (Observer + Composite) |
| Invalidation | `backend/src/infrastructure/repositories/invalidating/*` (Decorator) |
| Wiring | `backend/src/app.ts`, `backend/src/cache/createCacheProxy.ts` |
| Proof | `backend/test/CacheProxy.test.ts` |
| UI | `frontend/src/routes/_authenticated/cache.tsx`, `frontend/src/components/cache/*` |

> **STOP.** Read every file you will explain before saying anything about it. Do not work from memory: the code is the source of truth.

## Step 1: Explain in three layers

Write each layer as its own short section:

1. **One sentence.** What the file is for, in plain words a non-programmer would follow.
2. **Pattern role.** Which role it plays (Subject / RealSubject / Proxy / Observer / Composite / Decorator / Strategy / Factory / Composition Root) and which SOLID principle it demonstrates. Name the principle only if the code actually shows it.
3. **Line by line.** Walk through each method in execution order. Cite `path:line`. For each branch, say *why* it exists, e.g. "the generation check stops a slow response that started before an invalidation from writing stale data back".

## Step 2: Anticipate the professor

End with **"Likely questions"**: 3 questions an examiner would ask about this exact code, each with a 2–3 sentence model answer in simple language. Prefer "why" questions over "what" questions.

## Rules

- Use simple English. If the student writes in Albanian, answer in Albanian and keep technical terms (cache, proxy, TTL, hit, miss) in English.
- Never invent behaviour. If unsure, say "let me check" and Read again.
- No code comments are allowed in this repo, so never suggest adding comments as an explanation aid.
