-- M2: mutes (spec data 4, AC-M2-16). Owner only, all verbs. The muted user never sees
-- the row; the feed and notifications skip muted authors for the muter.
create table public.mutes (
  muter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  muted_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id),
  check (muter_id <> muted_id)
);

alter table public.mutes enable row level security;
alter table public.mutes force row level security;

revoke all on table public.mutes from public, anon, authenticated;
grant select, delete on table public.mutes to authenticated;
grant insert (muter_id, muted_id) on table public.mutes to authenticated;

create policy mutes_select_own on public.mutes for select to authenticated
  using (muter_id = auth.uid());

create policy mutes_insert_own on public.mutes for insert to authenticated
  with check (muter_id = auth.uid());

create policy mutes_delete_own on public.mutes for delete to authenticated
  using (muter_id = auth.uid());
