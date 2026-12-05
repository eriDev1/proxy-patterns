create extension if not exists pg_net;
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
  gutenberg_id text,
  created_at timestamptz not null default now(),
  synced_at timestamptz,
  details_synced_at timestamptz
);

create table if not exists public.reading_list (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  status text not null default 'to_read' check (status in ('to_read', 'reading', 'done')),
  rating smallint check (rating between 1 and 5),
  progress_page integer,
  page_count integer,
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists reading_list_user_book_idx on public.reading_list (user_id, book_id);

create table if not exists public.sync_topics (
  query text primary key,
  synced_at timestamptz
);

alter table public.sync_topics enable row level security;

insert into public.sync_topics (query) values
  ('design patterns'), ('software architecture'), ('clean code'), ('refactoring'),
  ('python programming'), ('javascript'), ('algorithms'), ('computer networks'),
  ('tolkien'), ('orwell'), ('dune'), ('science fiction'), ('fantasy'), ('history'),
  ('jane austen'), ('charles dickens'), ('sherlock holmes'), ('mark twain'), ('classic literature')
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

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  page integer not null check (page >= 1),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists bookmarks_user_idx on public.bookmarks (user_id, created_at desc);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid references public.books (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 200),
  remind_at timestamptz not null,
  repeat text not null default 'none' check (repeat in ('none', 'daily')),
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists reminders_due_idx on public.reminders (remind_at) where delivered_at is null;
create index if not exists reminders_user_idx on public.reminders (user_id, remind_at);

alter table public.bookmarks enable row level security;
alter table public.reminders enable row level security;

create table if not exists public.sync_requests (
  request_id bigint primary key,
  kind text not null check (kind in ('search', 'work')),
  ref text not null,
  created_at timestamptz not null default now()
);

alter table public.sync_requests enable row level security;

create or replace function public.request_open_library_sync(max_topics integer default 3, max_works integer default 30)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  request_headers constant jsonb := jsonb_build_object('User-Agent', 'CachingProxyDemo/1.0 (university design patterns project)');
  item record;
  sent integer := 0;
begin
  for item in
    select query from public.sync_topics
    where (synced_at is null or synced_at < now() - interval '1 day')
      and query not in (select ref from public.sync_requests where kind = 'search')
    order by synced_at nulls first
    limit max_topics
  loop
    insert into public.sync_requests (request_id, kind, ref)
    values (
      net.http_get(
        url := 'https://openlibrary.org/search.json',
        params := jsonb_build_object('q', item.query, 'limit', '50', 'fields', 'key,title,author_name,first_publish_year,cover_i,id_project_gutenberg'),
        headers := request_headers,
        timeout_milliseconds := 30000
      ),
      'search',
      item.query
    );
    sent := sent + 1;
  end loop;

  for item in
    select books.work_id from public.books
    left join public.reading_list on reading_list.book_id = books.id
    where (books.details_synced_at is null or books.details_synced_at < now() - interval '1 day')
      and books.work_id not in (select ref from public.sync_requests where kind = 'work')
    order by reading_list.id is null, books.details_synced_at nulls first
    limit max_works
  loop
    insert into public.sync_requests (request_id, kind, ref)
    values (
      net.http_get(
        url := 'https://openlibrary.org/works/' || item.work_id || '.json',
        headers := request_headers,
        timeout_milliseconds := 30000
      ),
      'work',
      item.work_id
    );
    sent := sent + 1;
  end loop;

  return sent;
end;
$$;

create or replace function public.apply_open_library_responses()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item record;
  body jsonb;
  cover integer;
  changed integer;
  imported integer := 0;
  detailed integer := 0;
  failed integer := 0;
begin
  for item in
    select requests.request_id, requests.kind, requests.ref, responses.status_code, responses.content, responses.error_msg
    from public.sync_requests as requests
    join net._http_response as responses on responses.id = requests.request_id
  loop
    begin
      if item.status_code <> 200 or item.status_code is null then
        raise exception 'status %: %', item.status_code, item.error_msg;
      end if;
      body := item.content::jsonb;

      if item.kind = 'search' then
        insert into public.books (work_id, title, authors, author_names, first_publish_year, cover_url, gutenberg_id, synced_at)
        select
          replace(doc->>'key', '/works/', ''),
          doc->>'title',
          array(select jsonb_array_elements_text(coalesce(doc->'author_name', '[]'))),
          array_to_string(array(select jsonb_array_elements_text(coalesce(doc->'author_name', '[]'))), ', '),
          (doc->>'first_publish_year')::integer,
          case when (doc->>'cover_i')::integer > 0
            then 'https://covers.openlibrary.org/b/id/' || (doc->>'cover_i') || '-M.jpg' end,
          (select min(id::integer)::text from jsonb_array_elements_text(coalesce(doc->'id_project_gutenberg', '[]')) as id where id ~ '^[0-9]+$'),
          now()
        from jsonb_array_elements(body->'docs') as doc
        where doc->>'key' like '/works/%' and doc->>'title' is not null
        on conflict (work_id) do update set
          title = excluded.title,
          authors = excluded.authors,
          author_names = excluded.author_names,
          first_publish_year = coalesce(excluded.first_publish_year, books.first_publish_year),
          cover_url = coalesce(books.cover_url, excluded.cover_url),
          gutenberg_id = excluded.gutenberg_id,
          synced_at = excluded.synced_at;
        get diagnostics changed = row_count;
        imported := imported + changed;
        update public.sync_topics set synced_at = now() where query = item.ref;
      else
        cover := nullif(body->'covers'->>0, '')::integer;
        update public.books set
          description = coalesce(
            case jsonb_typeof(body->'description')
              when 'string' then body->>'description'
              when 'object' then body->'description'->>'value'
            end,
            description
          ),
          subjects = coalesce(
            (select array_agg(subject) from (
              select jsonb_array_elements_text(body->'subjects') as subject limit 12
            ) as first_subjects),
            subjects
          ),
          cover_url = coalesce(
            cover_url,
            case when cover > 0 then 'https://covers.openlibrary.org/b/id/' || cover || '-M.jpg' end
          ),
          details_synced_at = now()
        where work_id = item.ref;
        detailed := detailed + 1;
      end if;
    exception when others then
      failed := failed + 1;
      raise warning 'Open Library % request for % failed: %', item.kind, item.ref, sqlerrm;
    end;
    delete from public.sync_requests where request_id = item.request_id;
  end loop;

  delete from public.sync_requests where created_at < now() - interval '1 hour';
  return jsonb_build_object('imported', imported, 'detailed', detailed, 'failed', failed);
end;
$$;

revoke execute on function public.request_open_library_sync(integer, integer) from public, anon, authenticated;
revoke execute on function public.apply_open_library_responses() from public, anon, authenticated;

select cron.schedule('open-library-request', '*/5 * * * *', $$select public.request_open_library_sync()$$);
select cron.schedule('open-library-apply', '* * * * *', $$select public.apply_open_library_responses()$$);

select public.request_open_library_sync(14, 60);
