---
name: proxy-review
version: 1.0.0
description: "Use when you review a diff in this repo before committing. Checks the Caching Proxy invariants (transparency, interface parity, DI through main.ts, no comments, tests) and reports findings in a fixed format. (proxy-patterns)"
allowed-tools:
  - Bash
  - Read
  - Grep
  - Glob
triggers:
  - review my changes
  - check the proxy
  - pre-commit review
---

# /proxy-review — invariant review for the Caching Proxy

## Step 0: Collect the diff

Run `git diff HEAD --stat` and `git diff HEAD`. If both are empty, print `Nothing to review: no local changes.` and stop.

## Step 1: Check the invariants

Check each invariant against the diff. Verify every `path:line` on disk before reporting it.

1. **Transparency.** `CacheProxy` implements `IDataFetcher<TQuery, TResult>` and returns exactly what the real fetcher returns, with no wrapper objects and no extra fields. Errors propagate unchanged and are never cached.
2. **Interface parity.** Every RealSubject and every proxy (`CacheProxy`, `RateLimitProxy`, `MetricsProxy`) implements `IDataFetcher`. Routes and `CatalogEditor` depend on `IDataFetcher`, `IManagedCache` or `ICacheInvalidator`, never on concrete proxies.
3. **Composition root.** Chains are assembled only in `backend/src/sources/createSource.ts`, infrastructure only in `backend/src/main.ts`. `backend/src/proxy/` must never import from `catalog/`, `openlibrary/`, `sources/` or `http/`. Chain order stays edge metrics → cache → rate limit → origin metrics → real.
4. **Observer purity.** `CacheProxy` emits events only through `ICacheObserver`. Logging, stats, and history stay in observers, and no `console.log` appears in the proxy.
5. **Invalidation.** Every write to cached data goes through `CatalogEditor` (or an equivalent class) that calls `invalidate()` after a successful write.
6. **Time.** Cache code reads time only via `IClock`, never `Date.now()` directly, so the tests stay deterministic.
7. **No comments.** The repo forbids code comments. Flag any `//` or `/* */` in `.ts` or `.tsx` (except `routeTree.gen.ts` and URLs).
8. **Tests.** A behaviour change in `backend/src/{proxy,sources,catalog,openlibrary,benchmark}/**` needs a matching test in the mirrored `backend/test/` folder. Run `cd backend && npm test` and report the result.
9. **Frontend.** New UI uses the primitives in `frontend/src/ui/`, lives in the right `frontend/src/features/*` folder, and only uses theme tokens (`bg-card`, `text-muted-foreground`, `border-line`, `bg-primary`) so dark mode keeps working. Run `cd frontend && npx tsc --noEmit && npx eslint src`.

## Step 2: Report

```
Proxy Review: N issues (X blocking, Y advisory)
[BLOCKING|ADVISORY] <invariant #> path:line: <one-line problem> → <one-line fix>
Tests: backend <pass/fail>, frontend typecheck <pass/fail>, lint <pass/fail>
```

If nothing was found, print `Proxy Review: clean.` followed by the test line.

## Rules

- `NO FINDINGS` beats a false blocker.
- Never commit, push, or edit files from this skill. Report only.
