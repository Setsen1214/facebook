-- Review fix N5: teen_blocked_between and is_teen_group_member answer false when a non-staff
-- caller passes only other people's ids, so nobody can probe blocks or group membership
-- through RPC. auth.uid() is null for the service role and pg_cron.
-- Callers checked in the catalog: policies pass auth.uid() (teen_comments_select,
-- teen_group_members_select, teen_posts_insert_approved); definer callers either pass
-- auth.uid() (teen_request_friend, teen_respond_friend) or are already caller-guarded
-- (teen_profile_visible -> teen_can_see, teen_post_visible, teen_can_dm).

create or replace function public.teen_blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is null or public.is_staff() or auth.uid() in (p_a, p_b))
    and exists (
      select 1 from public.teen_blocks b
      where (b.blocker_id = p_a and b.blocked_id = p_b) or (b.blocker_id = p_b and b.blocked_id = p_a)
    );
$$;

create or replace function public.is_teen_group_member(p_uid uuid, p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is null or public.is_staff() or auth.uid() = p_uid)
    and exists (select 1 from public.teen_group_members m where m.group_id = p_group and m.user_id = p_uid);
$$;
