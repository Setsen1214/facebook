-- M5: teen visibility (spec data 7, AC-M5-08, AC-M5-09, orchestrator rule "teen visibility").
-- teen_can_see(viewer, target): both still teen-space accounts, no block, and the same
-- person, accepted friends or members of a shared active group. Teen profiles are also
-- visible across a pending friend request (so the request can be answered).
create or replace function public.teen_can_see(p_viewer uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.profiles p where p.id in (p_viewer, p_target) and p.space = 'teen')
           = case when p_viewer = p_target then 1 else 2 end
    and (
      p_viewer = p_target
      or (not public.teen_blocked_between(p_viewer, p_target)
          and (public.teen_are_friends(p_viewer, p_target)
               or exists (
                 select 1 from public.teen_group_members a
                 join public.teen_group_members b on b.group_id = a.group_id and b.user_id = p_target
                 join public.teen_groups g on g.id = a.group_id and g.status = 'active'
                 where a.user_id = p_viewer)))
    );
$$;

revoke execute on function public.teen_can_see(uuid, uuid) from public, anon;
grant execute on function public.teen_can_see(uuid, uuid) to authenticated, service_role;

create or replace function public.teen_profile_visible(p_viewer uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_teen_approved(p_viewer)
    and (public.teen_can_see(p_viewer, p_target)
         or (not public.teen_blocked_between(p_viewer, p_target) and exists (
               select 1 from public.teen_friendships f
               where f.user_lo = least(p_viewer, p_target) and f.user_hi = greatest(p_viewer, p_target)
                 and f.status = 'pending')));
$$;

revoke execute on function public.teen_profile_visible(uuid, uuid) from public, anon;
grant execute on function public.teen_profile_visible(uuid, uuid) to authenticated, service_role;

drop policy teen_profiles_select_own_or_staff on public.teen_profiles;

create policy teen_profiles_select on public.teen_profiles for select to authenticated
  using (
    public.is_staff()
    or (public.teen_enabled() and (
          user_id = auth.uid()
          or (public.my_space() = 'teen' and public.teen_profile_visible(auth.uid(), user_id))))
  );
