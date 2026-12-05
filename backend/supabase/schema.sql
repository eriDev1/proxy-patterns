create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  isbn text not null unique,
  created_at timestamptz not null default now()
);

alter table public.books enable row level security;
