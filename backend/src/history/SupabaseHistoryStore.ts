import { SupabaseClient } from '@supabase/supabase-js';
import { BenchmarkRunRecord, CacheEventRecord, CacheKeyStats, MinuteMetrics, SettingsChange } from './HistoryRecords';
import { IHistoryStore } from './IHistoryStore';

interface MetricsRow {
  source: string;
  bucket_start: string;
  requests: number;
  hits: number;
  misses: number;
  stale: number;
  coalesced: number;
  throttled: number;
  errors: number;
  evictions: number;
  avg_miss_ms: number | null;
}

interface KeyStatsRow {
  source: string;
  cache_key: string;
  requests: number;
  served_from_cache: number;
  misses: number;
  avg_miss_ms: number | null;
  last_seen: string;
}

interface BenchmarkRow {
  mode: string;
  requests: number;
  concurrency: number;
  unique_queries: number;
  distribution: string;
  seed: number;
  duration_ms: number;
  throughput_rps: number;
  avg_ms: number;
  p50_ms: number;
  p95_ms: number;
  p99_ms: number;
  origin_calls: number;
  hits: number;
  misses: number;
  coalesced: number;
  failed: number;
  throttled: number;
  created_at: string;
}

interface SettingsRow {
  source: string;
  field: string;
  old_value: string;
  new_value: string;
  changed_at: string;
}

function check(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export class SupabaseHistoryStore implements IHistoryStore {
  constructor(private readonly supabase: SupabaseClient) {}

  async insertEvents(events: CacheEventRecord[]): Promise<void> {
    const { error } = await this.supabase.from('cache_events').insert(
      events.map((event) => ({
        source: event.source,
        event_type: event.eventType,
        cache_key: event.cacheKey,
        duration_ms: event.durationMs ?? null,
        created_at: event.createdAt,
      }))
    );
    check(error);
  }

  async upsertMetrics(metrics: MinuteMetrics[]): Promise<void> {
    const { error } = await this.supabase.from('cache_metrics').upsert(
      metrics.map((metric) => ({
        source: metric.source,
        bucket_start: metric.bucketStart,
        requests: metric.requests,
        hits: metric.hits,
        misses: metric.misses,
        stale: metric.stale,
        coalesced: metric.coalesced,
        throttled: metric.throttled,
        errors: metric.errors,
        evictions: metric.evictions,
        avg_miss_ms: metric.avgMissMs,
      }))
    );
    check(error);
  }

  async insertBenchmarkRun(run: BenchmarkRunRecord): Promise<void> {
    const { error } = await this.supabase.from('benchmark_runs').insert({
      mode: run.mode,
      requests: run.requests,
      concurrency: run.concurrency,
      unique_queries: run.uniqueQueries,
      distribution: run.distribution,
      seed: run.seed,
      duration_ms: run.durationMs,
      throughput_rps: run.throughputRps,
      avg_ms: run.avgMs,
      p50_ms: run.p50Ms,
      p95_ms: run.p95Ms,
      p99_ms: run.p99Ms,
      origin_calls: run.originCalls,
      hits: run.hits,
      misses: run.misses,
      coalesced: run.coalesced,
      failed: run.failed,
      throttled: run.throttled,
    });
    check(error);
  }

  async insertSettingsChanges(changes: SettingsChange[]): Promise<void> {
    const { error } = await this.supabase.from('settings_history').insert(
      changes.map((change) => ({
        source: change.source,
        field: change.field,
        old_value: change.oldValue,
        new_value: change.newValue,
      }))
    );
    check(error);
  }

  async metricsSince(source: string, since: Date): Promise<MinuteMetrics[]> {
    const { data, error } = await this.supabase
      .from('cache_metrics')
      .select('*')
      .eq('source', source)
      .gte('bucket_start', since.toISOString())
      .order('bucket_start', { ascending: true });
    check(error);
    return (data as MetricsRow[]).map((row) => ({
      source: row.source,
      bucketStart: row.bucket_start,
      requests: row.requests,
      hits: row.hits,
      misses: row.misses,
      stale: row.stale,
      coalesced: row.coalesced,
      throttled: row.throttled,
      errors: row.errors,
      evictions: row.evictions,
      avgMissMs: row.avg_miss_ms,
    }));
  }

  async topKeys(source: string, limit: number): Promise<CacheKeyStats[]> {
    const { data, error } = await this.supabase
      .from('cache_key_stats')
      .select('*')
      .eq('source', source)
      .order('requests', { ascending: false })
      .limit(limit);
    check(error);
    return (data as KeyStatsRow[]).map((row) => ({
      source: row.source,
      cacheKey: row.cache_key,
      requests: Number(row.requests),
      servedFromCache: Number(row.served_from_cache),
      misses: Number(row.misses),
      avgMissMs: row.avg_miss_ms,
      lastSeen: row.last_seen,
    }));
  }

  async benchmarkRuns(limit: number): Promise<BenchmarkRunRecord[]> {
    const { data, error } = await this.supabase
      .from('benchmark_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    check(error);
    return (data as BenchmarkRow[]).map((row) => ({
      mode: row.mode,
      requests: row.requests,
      concurrency: row.concurrency,
      uniqueQueries: row.unique_queries,
      distribution: row.distribution,
      seed: row.seed,
      durationMs: row.duration_ms,
      throughputRps: row.throughput_rps,
      avgMs: row.avg_ms,
      p50Ms: row.p50_ms,
      p95Ms: row.p95_ms,
      p99Ms: row.p99_ms,
      originCalls: row.origin_calls,
      hits: row.hits,
      misses: row.misses,
      coalesced: row.coalesced,
      failed: row.failed,
      throttled: row.throttled,
      createdAt: row.created_at,
    }));
  }

  async settingsChanges(limit: number): Promise<SettingsChange[]> {
    const { data, error } = await this.supabase
      .from('settings_history')
      .select('*')
      .order('changed_at', { ascending: false })
      .limit(limit);
    check(error);
    return (data as SettingsRow[]).map((row) => ({
      source: row.source,
      field: row.field,
      oldValue: row.old_value,
      newValue: row.new_value,
      changedAt: row.changed_at,
    }));
  }
}
