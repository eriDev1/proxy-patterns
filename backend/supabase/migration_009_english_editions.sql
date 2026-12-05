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

update public.sync_topics set synced_at = null;

select public.request_open_library_sync(19, 0);
