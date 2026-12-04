-- M1: is_active(uid) (spec data 1). True when the profile exists, is not banned,
-- deactivated or deleted, and has no active sanction. has_role/is_staff live in
-- m1_user_roles and my_space in m1_profiles (policies there need them first).
create or replace function public.is_active(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid
      and p.status not in ('banned', 'deactivated', 'deleted')
  )
  and not exists (
    select 1 from public.user_sanctions s
    where s.user_id = uid
      and s.lifted_at is null
      and s.starts_at <= now()
      and (s.ends_at is null or s.ends_at > now())
  );
$$;

revoke execute on function public.is_active(uuid) from public, anon;
grant execute on function public.is_active(uuid) to authenticated, service_role;
