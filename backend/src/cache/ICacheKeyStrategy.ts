export interface ICacheKeyStrategy<TQuery> {
  keyFor(query: TQuery): string;
}
