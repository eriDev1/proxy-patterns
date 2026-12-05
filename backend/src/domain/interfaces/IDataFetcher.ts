export interface IDataFetcher<TQuery, TResult> {
  fetch(query: TQuery): Promise<TResult>;
}
