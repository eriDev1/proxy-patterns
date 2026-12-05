# Caching Proxy: Design Patterns

A `CacheProxy` placed in front of a slow `DataFetcher` inside a library management app.

| Proxy role | Class |
|---|---|
| Subject | `IDataFetcher<TQuery, TResult>` |
| RealSubject | `BookCatalogFetcher`, `MemberDirectoryFetcher` (Supabase + simulated latency) |
| Proxy | `CacheProxy<TQuery, TResult>` |
| Client | `GetAllBooksUseCase`, `GetAllMembersUseCase` |

Features:
- caching by query key with a TTL you can change at runtime
- LRU eviction
- request coalescing for concurrent misses
- invalidation after writes
- hit and miss logging through observers
- a live **Cache Lab** dashboard

## Run

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Open http://localhost:3000 and go to **Cache Lab**.

## Test

```bash
cd backend && npm test
```
