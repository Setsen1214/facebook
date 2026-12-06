-- Review fix M4: export_my_rows() returns the caller's own rows for the export sections
-- that RLS can hide from their own author: sent messages (hidden under a block or after a
-- teen leaves the teen space) and the teen sections (hidden while the teen_space flag is
-- off). Keyed by auth.uid() only, same columns as src/lib/export-sections.ts, at most 5000
-- rows per section. Only bodies the caller wrote; never another user's message body.
create or replace function public.export_my_rows()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select auth.uid() as id)
  select jsonb_build_object(
    'messagesSent', coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at) from (
      select x.conversation_id, x.body, x.created_at, x.deleted_at from public.messages x, me
      where x.sender_id = me.id order by x.created_at desc limit 5000) m), '[]'::jsonb),
    'teenProfile', coalesce((select jsonb_agg(to_jsonb(t)) from (
      select x.display_name, x.hobbies, x.approved_at, x.created_at from public.teen_profiles x, me
      where x.user_id = me.id) t), '[]'::jsonb),
    'teenSettings', coalesce((select jsonb_agg(to_jsonb(t)) from (
      select x.friend_requests_allowed, x.group_join_allowed, x.dm_allowed, x.updated_at
      from public.teen_settings x, me where x.teen_id = me.id) t), '[]'::jsonb),
    'parentLinks', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from (
      select x.status, x.created_at, x.decided_at, x.approved_at, x.revoke_reason from public.parent_links x, me
      where me.id in (x.teen_id, x.parent_id) order by x.created_at desc limit 5000) t), '[]'::jsonb),
    'teenFriendships', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from (
      select x.status, x.created_at from public.teen_friendships x, me
      where me.id in (x.user_lo, x.user_hi) order by x.created_at desc limit 5000) t), '[]'::jsonb),
    'teenBlocks', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from (
      select x.blocked_id, x.created_at from public.teen_blocks x, me
      where x.blocker_id = me.id order by x.created_at desc limit 5000) t), '[]'::jsonb),
    'teenGroups', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from (
      select x.group_id, x.role, x.created_at from public.teen_group_members x, me
      where x.user_id = me.id order by x.created_at desc limit 5000) t), '[]'::jsonb),
    'teenPosts', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from (
      select x.kind, x.body, x.status, x.created_at from public.teen_posts x, me
      where x.author_id = me.id order by x.created_at desc limit 5000) t), '[]'::jsonb),
    'teenComments', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from (
      select x.post_id, x.body, x.status, x.created_at from public.teen_comments x, me
      where x.author_id = me.id order by x.created_at desc limit 5000) t), '[]'::jsonb)
  )
  from me where me.id is not null;
$$;

revoke execute on function public.export_my_rows() from public, anon;
grant execute on function public.export_my_rows() to authenticated;
