import { IClock } from '../shared/IClock';
import { IDataFetcher } from './IDataFetcher';
import { LatencyRecorder } from './metrics/LatencyRecorder';

export class MetricsProxy<TQuery, TResult> implements IDataFetcher<TQuery, TResult> {
  constructor(
    private readonly inner: IDataFetcher<TQuery, TResult>,
    private readonly recorder: LatencyRecorder,
    private readonly clock: IClock
  ) {}

  async fetch(query: TQuery): Promise<TResult> {
    const startedAt = this.clock.now();
    let succeeded = false;
    try {
      const result = await this.inner.fetch(query);
      succeeded = true;
      return result;
    } finally {
      this.recorder.record(this.clock.now() - startedAt, succeeded);
    }
  }
}
