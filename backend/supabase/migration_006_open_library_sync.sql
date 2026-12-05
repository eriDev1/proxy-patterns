  create extension if not exists pg_net;
  create extension if not exists pg_cron;

  select cron.unschedule(jobid) from cron.job where jobname = 'sync-books-from-open-library';
  drop function if exists public.sync_books_from_open_library(integer, integer);
  drop function if exists public.open_library_json(text);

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
          params := jsonb_build_object('q', item.query, 'limit', '50', 'fields', 'key,title,author_name,first_publish_year,cover_i'),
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
          insert into public.books (work_id, title, authors, author_names, first_publish_year, cover_url, synced_at)
          select
            replace(doc->>'key', '/works/', ''),
            doc->>'title',
            array(select jsonb_array_elements_text(coalesce(doc->'author_name', '[]'))),
            array_to_string(array(select jsonb_array_elements_text(coalesce(doc->'author_name', '[]'))), ', '),
            (doc->>'first_publish_year')::integer,
            case when (doc->>'cover_i')::integer > 0
              then 'https://covers.openlibrary.org/b/id/' || (doc->>'cover_i') || '-M.jpg' end,
            now()
          from jsonb_array_elements(body->'docs') as doc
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
