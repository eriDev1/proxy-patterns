import { ICacheKeyStrategy } from './ICacheKeyStrategy';

type Primitive = string | number | boolean | undefined;

export type CacheableQuery<TQuery> = { [K in keyof TQuery]: Primitive };

export class QueryKeyStrategy<TQuery extends CacheableQuery<TQuery>>
  implements ICacheKeyStrategy<TQuery>
{
  constructor(private readonly namespace: string) {}

  keyFor(query: TQuery): string {
    const parts = Object.entries(query as Record<string, Primitive>)
      .filter(([, value]) => value !== undefined && value !== '')
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, value]) => `${name}=${String(value)}`);
    return `${this.namespace}:${parts.join('&')}`;
  }
}
