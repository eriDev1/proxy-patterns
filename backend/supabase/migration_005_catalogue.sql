create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.reading_list (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books (id) on delete cascade,
  status text not null default 'to_read' check (status in ('to_read', 'reading', 'done')),
  rating smallint check (rating between 1 and 5),
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.reading_list (book_id, status, rating, added_at, updated_at)
select id, status, rating, added_at, updated_at from public.books
on conflict (book_id) do nothing;

alter table public.reading_list enable row level security;

alter table public.books drop column if exists status;
alter table public.books drop column if exists rating;
alter table public.books drop column if exists updated_at;
alter table public.books rename column added_at to created_at;
alter table public.books add column if not exists author_names text not null default '';
alter table public.books add column if not exists details_synced_at timestamptz;
update public.books set author_names = array_to_string(authors, ', ');
drop index if exists books_added_at_idx;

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

drop function if exists public.sync_books_from_open_library(integer);
drop function if exists public.sync_books_from_open_library();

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
