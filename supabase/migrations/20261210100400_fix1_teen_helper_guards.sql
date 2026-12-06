-- Review fix L1 (part 1): teen helper functions that policies call with the caller as
-- viewer return false when a non-staff user passes someone else as viewer, so nobody can
-- probe the teen graph through RPC. auth.uid() is null for the service role and pg_cron.
-- Definer callers always pass auth.uid() here (checked in the catalog), so they keep working.

create or replace function public.teen_profile_visible(p_viewer uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is null or public.is_staff() or p_viewer = auth.uid())
    and public.is_teen_approved(p_viewer)
    and (public.teen_can_see(p_viewer, p_target)
         or (not public.teen_blocked_between(p_viewer, p_target) and exists (
               select 1 from public.teen_friendships f
               where f.user_lo = least(p_viewer, p_target) and f.user_hi = greatest(p_viewer, p_target)
                 and f.status = 'pending')));
$$;

create or replace function public.teen_post_visible(p_viewer uuid, p_author uuid, p_group uuid, p_status text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is null or public.is_staff() or p_viewer = auth.uid())
    and public.teen_enabled()
    and exists (select 1 from public.profiles p where p.id = p_viewer and p.space = 'teen')
    and (p_viewer = p_author
      or (p_status = 'visible' and public.is_teen_approved(p_viewer)
          and exists (select 1 from public.profiles a where a.id = p_author and a.space = 'teen')
          and not public.teen_blocked_between(p_viewer, p_author)
          and ((p_group is null and public.teen_are_friends(p_viewer, p_author))
            or (p_group is not null and public.is_teen_group_member(p_viewer, p_group)
                and public.teen_group_active(p_group)))));
$$;

create or replace function public.is_parent_of(p_parent uuid, p_teen uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is null or public.is_staff() or auth.uid() in (p_parent, p_teen))
    and public.teen_enabled()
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

create or replace function public.teen_can_dm(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is null or public.is_staff() or auth.uid() in (p_a, p_b))
    and public.teen_enabled()
    and p_a <> p_b
    and public.is_teen_approved(p_a) and public.is_teen_approved(p_b)
    and public.teen_are_friends(p_a, p_b)
    and not public.teen_blocked_between(p_a, p_b)
    and (select count(*) from public.teen_settings s where s.teen_id in (p_a, p_b) and s.dm_allowed) = 2;
$$;
