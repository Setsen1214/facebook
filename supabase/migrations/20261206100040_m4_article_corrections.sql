-- M4: article_corrections (spec data 6, AC-M4-04). One row per edit after publish, written
-- only by edit_article(): the editor, the summary and a SHA-256 of the text before the
-- edit. Everyone who can read the article reads its history. No client insert, update
-- or delete; the trigger also blocks updates by any role, so a correction is permanent.
create table public.article_corrections (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  editor_id uuid not null,
  summary text not null check (char_length(btrim(summary)) between 10 and 500),
  before_hash text not null check (before_hash ~ '^[0-9a-f]{64}$'),
  corrected_at timestamptz not null default clock_timestamp(),
  created_at timestamptz not null default now()
);

create index article_corrections_article_idx on public.article_corrections (article_id, corrected_at desc);

alter table public.article_corrections enable row level security;
alter table public.article_corrections force row level security;

revoke all on table public.article_corrections from public, anon, authenticated;
grant select on table public.article_corrections to authenticated;

create policy article_corrections_select_as_article on public.article_corrections for select to authenticated
  using (exists (select 1 from public.articles a where a.id = article_id));

create or replace function public.article_corrections_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'article_corrections: rows cannot be changed' using errcode = '42501';
end;
$$;

revoke execute on function public.article_corrections_immutable() from public, anon, authenticated;

create trigger article_corrections_immutable
  before update on public.article_corrections
  for each row execute function public.article_corrections_immutable();
