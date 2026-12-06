-- M5: update_teen_settings (spec data 7, AC-M5-14). A linked parent may set any value. The
-- teen may only tighten: a value can go from true to false, never back to true; loosening
-- is the parent's decision. Null keeps the current value.
create or replace function public.update_teen_settings(
  p_teen uuid, p_friend_requests boolean default null, p_group_join boolean default null,
  p_dm boolean default null
)
returns public.teen_settings
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_old public.teen_settings;
  v_new public.teen_settings;
  v_parent boolean := public.is_parent_of(auth.uid(), p_teen);
begin
  if not public.teen_enabled() then
    raise exception 'teen_space_off' using errcode = '42501';
  end if;
  select * into v_old from public.teen_settings where teen_id = p_teen for update;
  if v_old.teen_id is null or not (v_parent or (p_teen = auth.uid() and public.my_space() = 'teen')) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not v_parent and (
       (p_friend_requests and not v_old.friend_requests_allowed)
    or (p_group_join and not v_old.group_join_allowed)
    or (p_dm and not v_old.dm_allowed)) then
    raise exception 'only_tighten' using errcode = '42501';
  end if;
  update public.teen_settings
    set friend_requests_allowed = coalesce(p_friend_requests, friend_requests_allowed),
        group_join_allowed = coalesce(p_group_join, group_join_allowed),
        dm_allowed = coalesce(p_dm, dm_allowed),
        updated_by = auth.uid(),
        updated_at = now()
    where teen_id = p_teen
    returning * into v_new;
  return v_new;
end;
$$;

revoke execute on function public.update_teen_settings(uuid, boolean, boolean, boolean) from public, anon;
grant execute on function public.update_teen_settings(uuid, boolean, boolean, boolean) to authenticated;
