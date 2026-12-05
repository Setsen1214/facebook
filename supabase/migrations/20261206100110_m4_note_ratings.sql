-- M4: note_ratings (spec data 6, AC-M4-06, AC-M4-07). One rating per rater per note
-- (helpful or not), changeable by the rater. Verified, active Main raters only, never
-- the note's author. Raters read own rows; staff read all. Rate limited in the service.
create table public.note_ratings (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.context_notes (id) on delete cascade,
  rater_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  helpful boolean not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (note_id, rater_id)
);

create index note_ratings_rater_idx on public.note_ratings (rater_id);

alter table public.note_ratings enable row level security;
alter table public.note_ratings force row level security;

revoke all on table public.note_ratings from public, anon, authenticated;
grant select on table public.note_ratings to authenticated;
grant insert (note_id, rater_id, helpful) on table public.note_ratings to authenticated;
grant update (helpful, updated_at) on table public.note_ratings to authenticated;

create policy note_ratings_select_own_or_staff on public.note_ratings for select to authenticated
  using (rater_id = auth.uid() or public.is_staff());

create policy note_ratings_insert_verified on public.note_ratings for insert to authenticated
  with check (
    rater_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and public.note_author(note_id) is distinct from auth.uid()
    and public.note_author(note_id) is not null
  );

create policy note_ratings_update_own on public.note_ratings for update to authenticated
  using (rater_id = auth.uid())
  with check (
    rater_id = auth.uid()
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and public.note_author(note_id) is distinct from auth.uid()
  );
