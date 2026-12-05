drop table if exists public.books;

alter table public.reading_list rename to books;
alter table public.books rename column work_key to work_id;
alter table public.books add column if not exists description text;
alter table public.books add column if not exists subjects text[] not null default '{}';
alter table public.books add column if not exists synced_at timestamptz;

create index if not exists books_added_at_idx on public.books (added_at desc);
