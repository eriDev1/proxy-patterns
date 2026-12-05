---
name: defense-drill
version: 1.0.0
description: "Use when the student wants to rehearse the oral defense. Asks 3 examiner-style questions about this Caching Proxy project, grades each answer out of 7 like the real rubric, and explains the gaps. (proxy-patterns)"
allowed-tools:
  - Read
  - Grep
  - Glob
  - AskUserQuestion
triggers:
  - quiz me
  - defense practice
  - mock exam
  - drill me
---

# /defense-drill — mock oral defense

The real defense: each student answers **3 questions, max 7 points each (21 total)**. A wrong answer also costs points from the document and slide grade. Simulate that pressure honestly.

## Step 0: Load the ground truth

Read these files before asking anything. Questions must be answerable from the code, not from textbook trivia:

- `backend/src/cache/CacheProxy.ts`
- `backend/src/cache/InMemoryCacheStore.ts`
- `backend/src/cache/cacheKey.ts`
- `backend/src/infrastructure/fetchers/SimulatedLatency.ts`
- `backend/src/cache/events/StatsCacheObserver.ts`
- `backend/src/infrastructure/fetchers/BookCatalogFetcher.ts`
- `backend/src/infrastructure/repositories/invalidating/InvalidatingBookRepository.ts`
- `backend/src/app.ts`
- `backend/test/CacheProxy.test.ts`

## Step 1: Pick 3 questions

Choose one from each band and never repeat a question asked earlier in the conversation:

| Band | Points focus | Examples |
|---|---|---|
| Concept | Proxy pattern theory | Proxy vs Decorator vs Adapter? What makes this proxy *transparent*? Which proxy kind is this (virtual, protection, caching, remote)? |
| Code | This implementation | Walk through `fetch()` on a miss. Why is `inFlight` needed? What does `generation` protect against? How is the cache key built and why sorted? |
| Trade-off | Judgement | Why does the latency live in the fetcher and not in the proxy? What if TTL is too long? Why not cache writes? What breaks with 2 server instances? Why are `findById` calls not cached? |

## Step 2: Ask one at a time

Ask each question with AskUserQuestion (free-text via "Other") or plainly, then wait. Never reveal the answer before the student responds.

## Step 3: Grade each answer

Score 0–7 using this rubric:

- **7**: correct, complete, and cites the real code or a concrete scenario
- **5–6**: correct but missing one key reason or detail
- **3–4**: partially correct, or vague and generic
- **1–2**: mostly wrong but shows some understanding
- **0**: no answer or completely wrong

Output per question:

```
Q1 (Concept): <question>
Score: N/7
What you nailed: …
What was missing: …
Model answer (≤4 sentences): …
Code to re-read: path:line
```

## Step 4: Summary

```
Total: NN/21
Weakest area: <band>
Next drill: /explain-code <file or concept>
```

## Rules

- Be strict. A generous mock grade fails the student on the real day.
- If the student answers in Albanian, grade in Albanian.
