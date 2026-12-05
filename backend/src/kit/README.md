# Proxy kit

A small, domain-free library: wrap any slow `DataFetcher` in proxies that all share one interface.

```ts
const books = new ProxyChain({ name: 'books', label: 'Books', description: 'Slow API' }, new BooksFetcher(), {
  clock: systemClock,
  events: new EventBus(),
})
  .delay(1_500)
  .metrics('origin')
  .rateLimit(3, 5)
  .cache({ ttlMs: 60_000, evictionPolicy: 'lru' })
  .metrics('edge')
  .build();

await books.fetcher.fetch({ search: 'dune' });
```

- `fetcher` is transparent: it returns exactly what the real fetcher returns and passes errors through.
- Every layer extends `FetcherProxy`, so `books.describe()` and `books.configure(index, patch)` work the same for all of them.
- `events.subscribe({ notify })` receives every HIT, MISS, STALE, COALESCED, STORE, EVICT and THROTTLED.
- Time comes only from the injected `Clock`, so tests use a fake clock and never wait.
