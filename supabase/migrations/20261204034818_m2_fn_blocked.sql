-- M2: visibility helpers (spec data 1, AC-M2-15, AC-M2-29).
-- is_blocked_between(a, b): a block row in either direction. Security definer, because
-- the blocks policy shows a row only to its blocker.
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks k
    where (k.blocker_id = a and k.blocked_id = b) or (k.blocker_id = b and k.blocked_id = a)
  );
$$;

revoke execute on function public.is_blocked_between(uuid, uuid) from public, anon;
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated, service_role;

-- is_banned(uid): profile status banned or an active ban sanction (AC-M2-29: content hidden).
create or replace function public.is_banned(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = uid and p.status = 'banned')
    or exists (
      select 1 from public.user_sanctions s
      where s.user_id = uid and s.kind = 'ban' and s.lifted_at is null and s.starts_at <= now()
    );
$$;

revoke execute on function public.is_banned(uuid) from public, anon;
grant execute on function public.is_banned(uuid) to authenticated, service_role;

-- can_see_user(uid): the caller may see Main content of uid. Both in Main (teen accounts
-- never see Main rows), uid not banned, deactivated or deleted, and no block either way.
-- Owner and staff checks stay in each policy.
create or replace function public.can_see_user(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.my_space() = 'main', false)
    and exists (
      select 1 from public.profiles p
      where p.id = uid and p.space = 'main' and p.status not in ('banned', 'deactivated', 'deleted')
    )
    and not public.is_banned(uid)
    and not public.is_blocked_between(auth.uid(), uid);
$$;

revoke execute on function public.can_see_user(uuid) from public, anon;
grant execute on function public.can_see_user(uuid) to authenticated, service_role;

-- Profiles: hide a blocked pair from each other (restrictive, combines with the M1 policy).
create policy profiles_select_not_blocked
  on public.profiles
  as restrictive
  for select
  to authenticated
  using (id = auth.uid() or public.is_staff() or not public.is_blocked_between(auth.uid(), id));
