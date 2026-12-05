import { SupabaseClient } from '@supabase/supabase-js';
import { fromRow, orThrow, toRow } from '../../shared/rows';
import { HistoryRepository } from './HistoryRepository';
import { BenchmarkRun, EventPage, EventPageQuery, EventRecord, KeyStats, MinuteMetrics, SettingsChange } from './types';

type Row = Record<string, unknown>;

export class SupabaseHistoryRepository implements HistoryRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async insertEvents(events: EventRecord[]): Promise<void> {
    orThrow(await this.supabase.from('cache_events').insert(events.map(toRow)));
  }

  async upsertMetrics(metrics: MinuteMetrics[]): Promise<void> {
    orThrow(
      await this.supabase.from('cache_metrics').upsert(metrics.map(toRow), { onConflict: 'source,bucket_start' })
    );
  }

  async insertBenchmarkRun(run: BenchmarkRun): Promise<void> {
    orThrow(await this.supabase.from('benchmark_runs').insert(toRow(run)));
  }

  async insertSettingsChanges(changes: SettingsChange[]): Promise<void> {
    orThrow(await this.supabase.from('settings_history').insert(changes.map(toRow)));
  }

  async events({ cursor, before, source, type, limit }: EventPageQuery): Promise<EventPage> {
    let query = this.supabase.from('cache_events').select('*').order('id', { ascending: false }).limit(limit);
    if (cursor) query = query.lt('id', cursor);
    else if (before) query = query.lt('created_at', new Date(before).toISOString());
    if (source) query = query.eq('source', source);
    if (type) query = query.eq('event_type', type);
    const items = orThrow(await query).map((row) => {
      const record = fromRow<EventRecord & { id: number }>(row);
      return {
        id: record.id,
        type: record.eventType,
        source: record.source,
        key: record.cacheKey,
        at: Date.parse(record.createdAt),
        durationMs: record.durationMs,
      };
    });
    return { items, nextCursor: items.length === limit ? items[items.length - 1].id : null };
  }

  async metricsSince(source: string, since: Date): Promise<MinuteMetrics[]> {
    return this.rows<MinuteMetrics>(
      this.supabase
        .from('cache_metrics')
        .select('*')
        .eq('source', source)
        .gte('bucket_start', since.toISOString())
        .order('bucket_start')
    );
  }

  async topKeys(source: string, limit: number): Promise<KeyStats[]> {
    return this.rows<KeyStats>(
      this.supabase
        .from('cache_key_stats')
        .select('*')
        .eq('source', source)
        .order('requests', { ascending: false })
        .limit(limit)
    );
  }

  async benchmarkRuns(limit: number): Promise<BenchmarkRun[]> {
    return this.rows<BenchmarkRun>(
      this.supabase.from('benchmark_runs').select('*').order('created_at', { ascending: false }).limit(limit)
    );
  }

  async settingsChanges(limit: number): Promise<SettingsChange[]> {
    return this.rows<SettingsChange>(
      this.supabase.from('settings_history').select('*').order('changed_at', { ascending: false }).limit(limit)
    );
  }

  private async rows<T>(query: PromiseLike<{ data: Row[] | null; error: { message: string } | null }>): Promise<T[]> {
    return orThrow(await query).map((row) => fromRow<T>(row));
  }
}
