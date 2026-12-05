# Caching Proxy

This is a university Design Patterns project (Programimi i Avancuar, UBT). A `CacheProxy` wraps a slow `DataFetcher`. It caches responses by query key with a configurable TTL, logs hits and misses, and is transparent to the caller. On top of that, the project composes three kinds of proxy (caching, protection/rate-limit, metrics) around two real sources: Supabase books and openlibrary.org.

## Commands

- Backend: `cd backend && npm run dev` (port 4000), `npm test`, `npm run typecheck`
- Frontend: `cd frontend && npm run dev` (port 3000), `npx tsc --noEmit`, `npx eslint src`, `npx prettier --check "src/**/*.{ts,tsx}"`
- Docs: `cd docs/generator && npm run docx` (`npm run diagrams` and `npm run screenshots` need both apps running)

## Map

- `backend/src/proxy/`: the generic pattern code. It never imports from `catalog/`, `openlibrary/`, `sources/` or `http/`.
- `backend/src/sources/createSource.ts`: the one place a proxy chain is assembled.
- `backend/src/main.ts`: the composition root, the only place infrastructure is created.
- `backend/test/`: mirrors `src/` and uses `FakeClock` and fakes from `test/fakes.ts`.
- `frontend/src/features/*`: API, hooks and components per feature. `frontend/src/ui`: primitives using the innoworks-style tokens in `styles.css`.

## Conventions

- **No code comments**, anywhere.
- One class per file. Constructor injection. `private readonly` dependencies.
- Proxy code reads time only through `IClock`.
- Frontend: theme tokens only (`bg-card`, `text-muted-foreground`, `border-line`, …), never raw palette colours for surfaces.

## Skills

`/explain-code`, `/defense-drill`, `/proxy-review`, `/add-cached-source`, `/demo-script` (in `.claude/skills/`).
