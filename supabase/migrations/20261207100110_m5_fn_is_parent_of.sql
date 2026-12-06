-- M5: is_parent_of(parent, teen) (spec data 1, AC-M5-06, AC-M5-10). True when an approved
-- link exists, the parent is an active, ID-verified Main user aged 18 or more and the teen
-- is still in the teen space. Orchestrator rule: a parent reads only the teen's settings,
-- friendships and group memberships (policies below and in later files), never profiles,
-- posts, comments, media or messages; display names come from parent_overview().
create or replace function public.is_parent_of(p_parent uuid, p_teen uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.teen_enabled()
    and exists (
      select 1 from public.parent_links l
      where l.parent_id = p_parent and l.teen_id = p_teen and l.status = 'approved'
    )
    and exists (select 1 from public.profiles t where t.id = p_teen and t.space = 'teen')
    and exists (select 1 from public.profiles p where p.id = p_parent and p.space = 'main')
    and public.is_active(p_parent)
    and public.is_verified(p_parent)
    and coalesce((select public.user_age(pp.birthdate) from public.profile_private pp
                  where pp.user_id = p_parent), 0) >= 18;
$$;

revoke execute on function public.is_parent_of(uuid, uuid) from public, anon;
grant execute on function public.is_parent_of(uuid, uuid) to authenticated, service_role;

-- can_be_parent(uid): the account may accept a link (verified, active, Main, 18+).
create or replace function public.can_be_parent(p_uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not exists (select 1 from public.profiles p where p.id = p_uid and p.space = 'main')
      or not public.is_active(p_uid) then 'not_allowed'
    when not public.is_verified(p_uid) then 'not_verified'
    when coalesce((select public.user_age(pp.birthdate) from public.profile_private pp
                   where pp.user_id = p_uid), 0) < 18 then 'under_18'
    else null end;
$$;

revoke execute on function public.can_be_parent(uuid) from public, anon, authenticated;

create policy teen_settings_select_parent on public.teen_settings for select to authenticated
  using (public.is_parent_of(auth.uid(), teen_id));
