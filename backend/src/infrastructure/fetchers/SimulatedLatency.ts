import { CacheSettings } from '../../cache/CacheSettings';
import { sleep } from '../../util/sleep';

export class SimulatedLatency {
  constructor(private readonly settings: CacheSettings) {}

  wait(): Promise<void> {
    return sleep(this.settings.latencyMs);
  }
}
