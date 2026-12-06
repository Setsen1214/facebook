-- M5: teen_blocks (spec data 7). Owner only. A block removes any friendship between the
-- two (trigger) and hides each from the other in every teen helper below.
create table public.teen_blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.teen_blocks enable row level security;
alter table public.teen_blocks force row level security;

revoke all on table public.teen_blocks from public, anon, authenticated;
grant select, delete on table public.teen_blocks to authenticated;
grant insert (blocker_id, blocked_id) on table public.teen_blocks to authenticated;

-- is_teen_account(uid): a teen-space profile (blocks may target teens the caller cannot see,
-- e.g. a commenter on a friend's post).
create or replace function public.is_teen_account(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = p_uid and p.space = 'teen');
$$;

revoke execute on function public.is_teen_account(uuid) from public, anon;
grant execute on function public.is_teen_account(uuid) to authenticated, service_role;

create policy teen_blocks_select_own on public.teen_blocks for select to authenticated
  using (public.teen_enabled() and blocker_id = auth.uid());

create policy teen_blocks_insert_own on public.teen_blocks for insert to authenticated
  with check (
    public.teen_enabled() and blocker_id = auth.uid() and public.my_space() = 'teen'
    and public.is_teen_account(blocked_id)
  );

create policy teen_blocks_delete_own on public.teen_blocks for delete to authenticated
  using (public.teen_enabled() and blocker_id = auth.uid());

create or replace function public.teen_blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.teen_blocks b
    where (b.blocker_id = p_a and b.blocked_id = p_b) or (b.blocker_id = p_b and b.blocked_id = p_a)
  );
$$;

revoke execute on function public.teen_blocked_between(uuid, uuid) from public, anon;
grant execute on function public.teen_blocked_between(uuid, uuid) to authenticated, service_role;
