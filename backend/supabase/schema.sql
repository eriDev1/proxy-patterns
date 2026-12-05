create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  work_id text not null unique,
  title text not null,
  authors text[] not null default '{}',
  author_names text not null default '',
  cover_url text,
  first_publish_year integer,
  description text,
  subjects text[] not null default '{}',
  created_at timestamptz not null default now(),
  synced_at timestamptz,
  details_synced_at timestamptz
);

create table if not exists public.reading_list (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books (id) on delete cascade,
  status text not null default 'to_read' check (status in ('to_read', 'reading', 'done')),
  rating smallint check (rating between 1 and 5),
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sync_topics (
  query text primary key,
  synced_at timestamptz
);

alter table public.sync_topics enable row level security;

insert into public.sync_topics (query) values
  ('design patterns'), ('software architecture'), ('clean code'), ('refactoring'),
  ('python programming'), ('javascript'), ('algorithms'), ('computer networks'),
  ('tolkien'), ('orwell'), ('dune'), ('science fiction'), ('fantasy'), ('history')
on conflict (query) do nothing;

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
alter table public.reading_list enable row level security;
alter table public.benchmark_runs enable row level security;
alter table public.cache_metrics enable row level security;
alter table public.cache_events enable row level security;
alter table public.settings_history enable row level security;

create or replace function public.open_library_json(path text)
returns jsonb
language plpgsql
set search_path = public, extensions
as $$
declare
  response record;
begin
  perform http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS', '15000');
  perform http_set_curlopt('CURLOPT_TIMEOUT_MS', '30000');
  select status, content into response
  from http((
    'GET',
    'https://openlibrary.org' || path,
    array[http_header('User-Agent', 'CachingProxyDemo/1.0 (university design patterns project)')],
    null,
    null
  )::http_request);
  if response.status <> 200 then
    raise exception 'Open Library answered %', response.status;
  end if;
  return response.content::jsonb;
end;
$$;

create or replace function public.sync_books_from_open_library(max_topics integer default 50, max_details integer default 300)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  topic record;
  book record;
  work jsonb;
  cover integer;
  changed integer;
  imported integer := 0;
  detailed integer := 0;
begin
  for topic in select query from public.sync_topics order by synced_at nulls first limit max_topics loop
    begin
      insert into public.books (work_id, title, authors, author_names, first_publish_year, cover_url, synced_at)
      select
        replace(doc->>'key', '/works/', ''),
        doc->>'title',
        array(select jsonb_array_elements_text(coalesce(doc->'author_name', '[]'))),
        array_to_string(array(select jsonb_array_elements_text(coalesce(doc->'author_name', '[]'))), ', '),
        (doc->>'first_publish_year')::integer,
        case when (doc->>'cover_i')::integer > 0
          then 'https://covers.openlibrary.org/b/id/' || (doc->>'cover_i') || '-M.jpg' end,
        clock_timestamp()
      from jsonb_array_elements(
        public.open_library_json(
          '/search.json?limit=50&fields=key,title,author_name,first_publish_year,cover_i&q=' || replace(topic.query, ' ', '+')
        )->'docs'
      ) as doc
      where doc->>'key' like '/works/%' and doc->>'title' is not null
      on conflict (work_id) do update set
        title = excluded.title,
        authors = excluded.authors,
        author_names = excluded.author_names,
        first_publish_year = coalesce(excluded.first_publish_year, books.first_publish_year),
        cover_url = coalesce(books.cover_url, excluded.cover_url),
        synced_at = excluded.synced_at;
      get diagnostics changed = row_count;
      imported := imported + changed;
      update public.sync_topics set synced_at = clock_timestamp() where query = topic.query;
    exception when others then
      raise warning 'Open Library search failed for %: %', topic.query, sqlerrm;
    end;
    perform pg_sleep(0.4);
  end loop;

  for book in
    select books.id, books.work_id from public.books
    left join public.reading_list on reading_list.book_id = books.id
    order by reading_list.id is null, books.details_synced_at nulls first
    limit max_details
  loop
    begin
      work := public.open_library_json('/works/' || book.work_id || '.json');
      cover := nullif(work->'covers'->>0, '')::integer;
      update public.books set
        description = coalesce(
          case jsonb_typeof(work->'description')
            when 'string' then work->>'description'
            when 'object' then work->'description'->>'value'
          end,
          description
        ),
        subjects = coalesce(
          (select array_agg(subject) from (
            select jsonb_array_elements_text(work->'subjects') as subject limit 12
          ) as first_subjects),
          subjects
        ),
        cover_url = coalesce(
          cover_url,
          case when cover > 0 then 'https://covers.openlibrary.org/b/id/' || cover || '-M.jpg' end
        ),
        details_synced_at = clock_timestamp()
      where id = book.id;
      detailed := detailed + 1;
    exception when others then
      raise warning 'Open Library details failed for %: %', book.work_id, sqlerrm;
      update public.books set details_synced_at = clock_timestamp() where id = book.id;
    end;
    perform pg_sleep(0.4);
  end loop;

  return jsonb_build_object('imported', imported, 'detailed', detailed);
end;
$$;

revoke execute on function public.open_library_json(text) from public, anon, authenticated;
revoke execute on function public.sync_books_from_open_library(integer, integer) from public, anon, authenticated;

select cron.schedule(
  'sync-books-from-open-library',
  '0 3 * * *',
  $$set statement_timeout = '30min'; select public.sync_books_from_open_library()$$
);

set statement_timeout = '10min';
select public.sync_books_from_open_library(50, 40);
