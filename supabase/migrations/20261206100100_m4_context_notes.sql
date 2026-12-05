-- M4: context_notes (spec data 6, AC-M4-06, AC-M4-07). A verified, active Main user adds
-- one note per article. Readers see a note only when note_bridge_status() = 'shown'.
-- Verified users (the possible raters) also read visible notes that still need ratings,
-- so they can rate them; the author reads own notes; staff read all. Labels only:
-- nothing is deleted; staff hide through moderate_content(). No client update.
create table public.context_notes (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 20 and 800),
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (article_id, author_id)
);

create index context_notes_article_idx on public.context_notes (article_id, created_at);

alter table public.context_notes enable row level security;
alter table public.context_notes force row level security;

revoke all on table public.context_notes from public, anon, authenticated;
grant select on table public.context_notes to authenticated;
grant insert (article_id, author_id, body) on table public.context_notes to authenticated;

create policy context_notes_insert_verified on public.context_notes for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and exists (select 1 from public.articles a where a.id = article_id and a.status = 'published')
  );

-- Author of a note, readable by the rating policy without exposing the note row.
create or replace function public.note_author(p_note uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select n.author_id from public.context_notes n where n.id = p_note;
$$;

revoke execute on function public.note_author(uuid) from public, anon;
grant execute on function public.note_author(uuid) to authenticated;
