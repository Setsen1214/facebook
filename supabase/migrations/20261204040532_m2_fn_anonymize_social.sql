-- M2: anonymize_social(uid) (spec data 10.5, AC-M1-20 extended). Called only by
-- anonymize_user(). The tombstone profile row keeps its id, so rows that must stay
-- (conversations, reports, moderation_actions) keep pointing at a profile without PII.
-- Posts and comments become empty removed tombstones; the user's messages are deleted
-- (body and image cleared); likes, follows, blocks, mutes and notifications are deleted;
-- businesses are tombstoned and their products deleted; report notes and snapshots that
-- hold the user's content are cleared. The service deletes the storage folders.
create or replace function public.anonymize_social(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform set_config('app.moderation', 'on', true);
  delete from public.post_images i using public.posts p
    where i.post_id = p.id and p.author_id = p_uid;
  update public.posts
    set body = '', status = 'removed', moderation_reason = null, edited_at = null
    where author_id = p_uid;
  update public.comments
    set body = 'Устгагдсан', status = 'removed', moderation_reason = null
    where author_id = p_uid;
  update public.messages
    set deleted_at = coalesce(deleted_at, now()), body = null, image_path = null
    where sender_id = p_uid;

  delete from public.likes where user_id = p_uid;
  delete from public.follows where follower_id = p_uid or followee_id = p_uid;
  delete from public.blocks where blocker_id = p_uid or blocked_id = p_uid;
  delete from public.mutes where muter_id = p_uid or muted_id = p_uid;
  delete from public.notifications where user_id = p_uid or actor_id = p_uid;

  delete from public.business_products bp using public.businesses b
    where bp.business_id = b.id and b.owner_id = p_uid;
  update public.businesses
    set name = 'Устгагдсан', bio = null, city = null, avatar_path = null,
        contact_kind = 'message', contact_value = null, status = 'removed', moderation_reason = null
    where owner_id = p_uid;

  update public.reports set note = null where reporter_id = p_uid;
  update public.reports set snapshot = null
    where snapshot @> jsonb_build_array(jsonb_build_object('sender_id', p_uid))
       or snapshot ->> 'author_id' = p_uid::text;
  perform set_config('app.moderation', 'off', true);
end;
$$;

revoke execute on function public.anonymize_social(uuid) from public, anon, authenticated;
grant execute on function public.anonymize_social(uuid) to service_role;
