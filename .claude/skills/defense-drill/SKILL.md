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

- `backend/src/proxy/CacheProxy.ts`
- `backend/src/proxy/RateLimitProxy.ts`
- `backend/src/proxy/MetricsProxy.ts`
- `backend/src/sources/createSource.ts`
- `backend/src/proxy/eviction/LfuPolicy.ts`
- `backend/src/proxy/store/InMemoryCacheStore.ts`
- `backend/src/proxy/cacheKey.ts`
- `backend/src/proxy/events/EventHistoryCacheObserver.ts`
- `backend/src/catalog/CatalogEditor.ts`
- `backend/src/benchmark/BenchmarkRunner.ts`
- `backend/src/main.ts`
- `backend/test/proxy/CacheProxy.test.ts`

## Step 1: Pick 3 questions

Choose one from each band and never repeat a question asked earlier in the conversation:

| Band | Points focus | Examples |
|---|---|---|
| Concept | Proxy pattern theory | Proxy vs Decorator vs Adapter? What makes the chain *transparent*? Name the three proxy kinds in this project and what each controls. Why can proxies be nested? |
| Code | This implementation | Walk through `CacheProxy.fetch()` for miss, hit, stale and coalesced. What does `generation` protect against? How does the token bucket refill? How does LFU pick a victim? How do events reach the browser? |
| Trade-off | Judgement | Why is RateLimitProxy *behind* the cache? Why is p95 similar in the benchmark while the average is 5× better? When is stale-while-revalidate wrong to use? What breaks with 2 server instances? LRU vs LFU for a Zipf workload? |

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
