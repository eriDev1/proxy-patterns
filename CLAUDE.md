# Caching Proxy: E-Library

This is a university Design Patterns project. A `CacheProxy` wraps a slow `DataFetcher`, simulates latency, caches results by query key with a configurable TTL, and logs hits and misses. The caller cannot tell the proxy is there. The library app (Fastify + Supabase backend, TanStack Start frontend) is the host system.

## Commands

- Backend: `cd backend && npm run dev` (port 4000), `npm test`, `npm run typecheck`
- Frontend: `cd frontend && npm run dev` (port 3000), `npx tsc --noEmit`, `npx eslint src`

## Map

- `backend/src/cache/`: the proxy (`CacheProxy`), store (TTL + LRU), key strategy, settings, registry, and events/observers
- `backend/src/infrastructure/fetchers/`: the RealSubjects (Supabase reads plus `SimulatedLatency`)
- `backend/src/infrastructure/repositories/invalidating/`: decorators that clear the cache after writes
- `backend/src/app.ts`: the composition root, the only place where everything is wired
- `backend/test/`: vitest specs that use a fake clock
- `frontend/src/routes/_authenticated/cache.tsx`: the Cache Lab dashboard; components live in `frontend/src/components/cache/`, primitives in `frontend/src/components/ui/`

## Conventions

- **No code comments**, anywhere. The code must explain itself through names.
- One class or interface per file. Constructor injection only. `private readonly` dependencies.
- Use cases depend on interfaces (`IDataFetcher`, `ICacheInvalidator`), never on concrete cache classes.
- Cache code gets time from `IClock`, never from `Date.now()`.
- Frontend: zinc palette, primitives from `components/ui`, Prettier style (no semicolons, single quotes).

## Skills

`/explain-code`, `/defense-drill`, `/proxy-review`, `/add-cached-source`, `/demo-script` (in `.claude/skills/`).
