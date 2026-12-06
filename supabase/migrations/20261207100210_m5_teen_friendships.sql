-- M5: teen_friendships (spec data 7, AC-M5-09). One row per pair (user_lo < user_hi).
-- Written only through m5_fn_teen_friends. Select: the two teens, their linked parents
-- (read-only, orchestrator rule: friends list), staff. Main users never read a row.
create table public.teen_friendships (
  id uuid primary key default gen_random_uuid(),
  user_lo uuid not null references public.profiles (id) on delete cascade,
  user_hi uuid not null references public.profiles (id) on delete cascade,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'removed')),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (user_lo < user_hi),
  check (requested_by in (user_lo, user_hi)),
  unique (user_lo, user_hi)
);

create index teen_friendships_hi_idx on public.teen_friendships (user_hi);

alter table public.teen_friendships enable row level security;
alter table public.teen_friendships force row level security;

revoke all on table public.teen_friendships from public, anon, authenticated;
grant select on table public.teen_friendships to authenticated;

create policy teen_friendships_select on public.teen_friendships for select to authenticated
  using (
    public.is_staff()
    or (public.teen_enabled() and public.my_space() = 'teen' and auth.uid() in (user_lo, user_hi))
    or public.is_parent_of(auth.uid(), user_lo)
    or public.is_parent_of(auth.uid(), user_hi)
  );

create or replace function public.teen_are_friends(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.teen_friendships f
    where f.user_lo = least(p_a, p_b) and f.user_hi = greatest(p_a, p_b) and f.status = 'accepted'
  );
$$;

revoke execute on function public.teen_are_friends(uuid, uuid) from public, anon;
grant execute on function public.teen_are_friends(uuid, uuid) to authenticated, service_role;

-- A block ends the friendship.
create or replace function public.teen_blocks_unfriend()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.teen_friendships set status = 'removed', updated_at = now()
    where user_lo = least(new.blocker_id, new.blocked_id) and user_hi = greatest(new.blocker_id, new.blocked_id)
      and status in ('pending', 'accepted');
  return new;
end;
$$;

revoke execute on function public.teen_blocks_unfriend() from public, anon, authenticated;

create trigger teen_blocks_unfriend after insert on public.teen_blocks
  for each row execute function public.teen_blocks_unfriend();
