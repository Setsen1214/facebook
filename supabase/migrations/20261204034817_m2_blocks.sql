-- M2: blocks (spec data 4, AC-M2-15). Only the blocker sees and manages their rows.
-- A block hides both users from each other everywhere (is_blocked_between, m2_fn_blocked)
-- and removes follows in both directions (trigger in m2_follows).
create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index blocks_blocked_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;
alter table public.blocks force row level security;

revoke all on table public.blocks from public, anon, authenticated;
grant select, delete on table public.blocks to authenticated;
grant insert (blocker_id, blocked_id) on table public.blocks to authenticated;

create policy blocks_select_own on public.blocks for select to authenticated
  using (blocker_id = auth.uid());

create policy blocks_insert_own on public.blocks for insert to authenticated
  with check (blocker_id = auth.uid());

create policy blocks_delete_own on public.blocks for delete to authenticated
  using (blocker_id = auth.uid());
