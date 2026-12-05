type Primitive = string | number | boolean | undefined;

export type Query<TQuery> = { [K in keyof TQuery]: Primitive };

export function buildCacheKey<TQuery extends Query<TQuery>>(namespace: string, query: TQuery): string {
  const parts = Object.entries(query as Record<string, Primitive>)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name}=${String(value)}`);
  return `${namespace}:${parts.join('&')}`;
}
