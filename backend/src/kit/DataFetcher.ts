export interface DataFetcher<TQuery, TResult> {
  fetch(query: TQuery): Promise<TResult>;
}
