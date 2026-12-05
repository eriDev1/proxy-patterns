import { sleep } from '../../util/sleep';

const DEFAULT_DELAY_MS = 1_500;
const MAX_DELAY_MS = 10_000;

export class SimulatedLatency {
  private currentDelayMs: number;

  constructor(delayMs: number = DEFAULT_DELAY_MS) {
    this.currentDelayMs = SimulatedLatency.normalize(delayMs);
  }

  get delayMs(): number {
    return this.currentDelayMs;
  }

  setDelay(delayMs: number): void {
    this.currentDelayMs = SimulatedLatency.normalize(delayMs);
  }

  wait(): Promise<void> {
    return sleep(this.currentDelayMs);
  }

  private static normalize(delayMs: number): number {
    return Math.min(MAX_DELAY_MS, Math.max(0, Math.round(delayMs)));
  }
}
