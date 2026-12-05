create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  work_id text not null unique,
  title text not null,
  authors text[] not null default '{}',
  cover_url text,
  first_publish_year integer,
  description text,
  subjects text[] not null default '{}',
  status text not null default 'to_read' check (status in ('to_read', 'reading', 'done')),
  rating smallint check (rating between 1 and 5),
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  synced_at timestamptz
);

create index if not exists books_added_at_idx on public.books (added_at desc);

create table if not exists public.benchmark_runs (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('proxy', 'direct')),
  requests integer not null,
  concurrency integer not null,
  unique_queries integer not null,
  distribution text not null,
  seed integer not null,
  duration_ms double precision not null,
  throughput_rps double precision not null,
  avg_ms double precision not null,
  p50_ms double precision not null,
  p95_ms double precision not null,
  p99_ms double precision not null,
  origin_calls integer not null,
  hits integer not null,
  misses integer not null,
  coalesced integer not null,
  failed integer not null,
  throttled integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cache_metrics (
  source text not null,
  bucket_start timestamptz not null,
  requests integer not null default 0,
  hits integer not null default 0,
  misses integer not null default 0,
  stale integer not null default 0,
  coalesced integer not null default 0,
  throttled integer not null default 0,
  errors integer not null default 0,
  evictions integer not null default 0,
  avg_miss_ms double precision,
  primary key (source, bucket_start)
);

create table if not exists public.cache_events (
  id bigint generated always as identity primary key,
  source text not null,
  event_type text not null,
  cache_key text not null,
  duration_ms double precision,
  created_at timestamptz not null default now()
);

create index if not exists cache_events_created_at_idx on public.cache_events (created_at desc);
create index if not exists cache_events_key_idx on public.cache_events (source, cache_key);

create table if not exists public.settings_history (
  id bigint generated always as identity primary key,
  source text not null,
  field text not null,
  old_value text not null,
  new_value text not null,
  changed_at timestamptz not null default now()
);

create or replace view public.cache_key_stats as
select
  source,
  cache_key,
  count(*) filter (where event_type in ('HIT', 'STALE', 'COALESCED', 'MISS')) as requests,
  count(*) filter (where event_type in ('HIT', 'STALE', 'COALESCED')) as served_from_cache,
  count(*) filter (where event_type = 'MISS') as misses,
  avg(duration_ms) filter (where event_type = 'STORE') as avg_miss_ms,
  max(created_at) as last_seen
from public.cache_events
group by source, cache_key;

alter table public.books enable row level security;
alter table public.benchmark_runs enable row level security;
alter table public.cache_metrics enable row level security;
alter table public.cache_events enable row level security;
alter table public.settings_history enable row level security;
