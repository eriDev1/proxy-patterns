import { IClock } from '../../domain/interfaces/IClock';

export class SystemClock implements IClock {
  now(): number {
    return performance.timeOrigin + performance.now();
  }
}
