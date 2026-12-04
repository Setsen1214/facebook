-- M1: is_verified(uid) (spec data 1). Verified and not locked. Used by create policies
-- of Main tables (M2) and by the verification flow.
create or replace function public.is_verified(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.verifications v
    where v.user_id = uid and v.verified and not v.locked
  );
$$;

revoke execute on function public.is_verified(uuid) from public, anon;
grant execute on function public.is_verified(uuid) to authenticated, service_role;
