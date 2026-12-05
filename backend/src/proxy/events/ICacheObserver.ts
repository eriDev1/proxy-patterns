import { CacheEvent } from './CacheEvent';

export interface ICacheObserver {
  notify(event: CacheEvent): void;
}
