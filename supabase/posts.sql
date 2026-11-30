-- Editorial / CMS posts served alongside file-based pages.
-- Run in the Supabase SQL editor. Safe to re-run.
--
-- RLS: anon/authenticated may SELECT published rows only.
-- Writes use SUPABASE_SECRET_KEY (service role bypasses RLS).

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  type text not null
    check (type in ('report', 'research', 'best', 'compare', 'glossary', 'blog')),
  slug text not null,
  title text not null,
  h1 text not null default '',
  meta_description text not null default '',
  excerpt text not null default '',
  content_markdown text not null default '',
  faq jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}'::text[],
  hero_image_url text not null default '',
  author text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  noindex boolean not null default false,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (type, slug)
);

create index if not exists posts_type_status_published_idx
  on public.posts (type, status, published_at desc nulls last);

create index if not exists posts_status_published_idx
  on public.posts (status, published_at desc nulls last)
  where status = 'published';

-- Keep updated_at fresh on every UPDATE.
-- SET search_path avoids the Supabase "function_search_path_mutable" lint warning.
create or replace function public.posts_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row
  execute function public.posts_set_updated_at();

-- Set published_at on the first transition to published.
create or replace function public.posts_set_published_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if new.published_at is null then
      new.published_at = now();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists posts_set_published_at on public.posts;
create trigger posts_set_published_at
  before insert or update of status, published_at on public.posts
  for each row
  execute function public.posts_set_published_at();

alter table public.posts enable row level security;

-- Public (anon / authenticated) may read published posts only.
drop policy if exists posts_public_read_published on public.posts;
create policy posts_public_read_published
  on public.posts
  for select
  to anon, authenticated
  using (status = 'published');

-- No insert/update/delete policies for anon/authenticated.
-- Server writes use the service role key, which bypasses RLS.
