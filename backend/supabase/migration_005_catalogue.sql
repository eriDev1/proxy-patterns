create table if not exists public.reading_list (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books (id) on delete cascade,
  status text not null default 'to_read' check (status in ('to_read', 'reading', 'done')),
  rating smallint check (rating between 1 and 5),
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


alter table public.reading_list enable row level security;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'books' and column_name = 'status'
  ) then
    insert into public.reading_list (book_id, status, rating, added_at, updated_at)
    select id, status, rating, added_at, updated_at from public.books
    on conflict (book_id) do nothing;
    alter table public.books drop column status;
    alter table public.books drop column rating;
    alter table public.books drop column updated_at;
    alter table public.books rename column added_at to created_at;
  end if;
end;
$$;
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
