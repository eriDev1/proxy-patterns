type Primitive = string | number | boolean | undefined;

export type CacheableQuery<TQuery> = { [K in keyof TQuery]: Primitive };

export function buildCacheKey<TQuery extends CacheableQuery<TQuery>>(
  namespace: string,
  query: TQuery
): string {
  const parts = Object.entries(query as Record<string, Primitive>)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name}=${String(value)}`);
  return `${namespace}:${parts.join('&')}`;
}
