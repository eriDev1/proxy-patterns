# Caching Proxy

This is a university Design Patterns project. A `CacheProxy` wraps a slow `DataFetcher`, simulates latency, caches results by query key with a configurable TTL, and logs hits and misses. The caller cannot tell the proxy is there. The only domain is a book catalogue stored in Supabase.

## Commands

- Backend: `cd backend && npm run dev` (port 4000), `npm test`, `npm run typecheck`
- Frontend: `cd frontend && npm run dev` (port 3000), `npx tsc --noEmit`, `npx eslint src`

## Map

- `backend/src/proxy/`: the pattern, generic and with no knowledge of books
- `backend/src/catalog/`: the RealSubject (`BookCatalogFetcher`), the repository, and `CatalogEditor` (writes and invalidation)
- `backend/src/http/`: route registration functions with JSON schemas
- `backend/src/main.ts`: the composition root, the only place that calls `new` on infrastructure
- `backend/test/`: mirrors `src/`
- `frontend/src/features/{cache,books}`: API, hooks and components per feature; primitives live in `frontend/src/ui`

## Conventions

- **No code comments**, anywhere. Names explain the code.
- One class per file. Constructor injection only. `private readonly` dependencies.
- `proxy/` never imports from `catalog/` or `http/`.
- Cache code gets time from `IClock`, never from `Date.now()`.
- Frontend: zinc palette, `ui/` primitives, Prettier style (no semicolons, single quotes).

## Skills

`/explain-code`, `/defense-drill`, `/proxy-review`, `/add-cached-source`, `/demo-script` (in `.claude/skills/`).
