import { BenchmarkRunRecord, CacheEventRecord, CacheKeyStats, MinuteMetrics, SettingsChange } from './HistoryRecords';

export interface IHistoryStore {
  insertEvents(events: CacheEventRecord[]): Promise<void>;
  upsertMetrics(metrics: MinuteMetrics[]): Promise<void>;
  insertBenchmarkRun(run: BenchmarkRunRecord): Promise<void>;
  insertSettingsChanges(changes: SettingsChange[]): Promise<void>;
  metricsSince(source: string, since: Date): Promise<MinuteMetrics[]>;
  topKeys(source: string, limit: number): Promise<CacheKeyStats[]>;
  benchmarkRuns(limit: number): Promise<BenchmarkRunRecord[]>;
  settingsChanges(limit: number): Promise<SettingsChange[]>;
}
