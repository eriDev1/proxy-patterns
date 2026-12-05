import { BenchmarkRun, EventPage, EventPageQuery, EventRecord, KeyStats, MinuteMetrics, SettingsChange } from './types';

export interface HistoryRepository {
  insertEvents(events: EventRecord[]): Promise<void>;
  upsertMetrics(metrics: MinuteMetrics[]): Promise<void>;
  insertBenchmarkRun(run: BenchmarkRun): Promise<void>;
  insertSettingsChanges(changes: SettingsChange[]): Promise<void>;
  events(query: EventPageQuery): Promise<EventPage>;
  metricsSince(source: string, since: Date): Promise<MinuteMetrics[]>;
  topKeys(source: string, limit: number): Promise<KeyStats[]>;
  benchmarkRuns(limit: number): Promise<BenchmarkRun[]>;
  settingsChanges(limit: number): Promise<SettingsChange[]>;
}
