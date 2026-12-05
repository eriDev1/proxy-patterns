alter table public.reading_list
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

alter table public.reading_list drop constraint if exists reading_list_book_id_key;

create unique index if not exists reading_list_user_book_idx on public.reading_list (user_id, book_id);
