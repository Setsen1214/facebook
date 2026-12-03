-- M0: is_feature_on(name): true only when the flag row exists and is enabled.
-- Security definer so policies and anonymous flows (register page via server) can check a flag
-- without table access. Returns a boolean only; flag names are not secret.
create or replace function public.is_feature_on(flag_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select f.enabled from public.feature_flags f where f.name = flag_name),
    false
  );
$$;

revoke execute on function public.is_feature_on(text) from public;
grant execute on function public.is_feature_on(text) to anon, authenticated, service_role;
