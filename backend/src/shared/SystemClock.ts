import { IClock } from './IClock';

export class SystemClock implements IClock {
  now(): number {
    return performance.timeOrigin + performance.now();
  }
}
