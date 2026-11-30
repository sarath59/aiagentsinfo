-- Optional fit / platform fields for directory_submissions.
-- Run in the Supabase SQL editor after the base directory_submissions table exists.
-- Safe to re-run.

alter table public.directory_submissions
  add column if not exists docs_url text not null default '',
  add column if not exists platforms text not null default '',
  add column if not exists best_for text not null default '',
  add column if not exists not_for text not null default '';
