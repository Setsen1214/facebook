-- M5: teen_enabled() (spec data 7, AC-M5-01). True only while the feature flag `teen_space`
-- is on. Every teen policy and teen write function calls it, so turning the flag off makes
-- every teen table reject client writes and reads (staff keep read access for moderation).
create or replace function public.teen_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_feature_on('teen_space');
$$;

revoke execute on function public.teen_enabled() from public, anon;
grant execute on function public.teen_enabled() to authenticated, service_role;
