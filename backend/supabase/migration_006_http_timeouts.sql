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

set statement_timeout = '10min';
select public.sync_books_from_open_library(50, 40);
