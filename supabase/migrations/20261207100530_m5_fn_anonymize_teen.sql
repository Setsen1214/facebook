-- M5: anonymize_teen(uid) (spec data 10.5, AC-M5-22). Part of anonymize_user v9: removes
-- the user's teen data and teen links. Teen DM bodies and images are tombstoned (the
-- social step then handles the user's messages as for every account). A parent being
-- deleted revokes their links; their teens lose posting rights if no approved link is left.
-- Storage objects in teen-media are deleted by the storage scrub cron (M6).
create or replace function public.anonymize_teen(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_teen uuid;
begin
  for v_teen in
    update public.parent_links
      set status = 'revoked', revoke_reason = 'deleted', token_hash = null, parent_email_hash = null, decided_at = now()
      where parent_id = p_uid and status in ('invited', 'accepted', 'approved')
      returning teen_id
  loop
    perform public.refresh_teen_approval(v_teen);
  end loop;
  update public.parent_links
    set status = 'revoked', revoke_reason = 'deleted', token_hash = null, parent_email_hash = null, decided_at = now()
    where teen_id = p_uid and status in ('invited', 'accepted', 'approved');

  update public.messages m
    set body = null, image_path = null, deleted_at = coalesce(m.deleted_at, now())
    from public.conversations c
    where c.id = m.conversation_id and c.kind = 'teen' and m.sender_id = p_uid;

  delete from public.teen_comments where author_id = p_uid;
  delete from public.teen_posts where author_id = p_uid;
  delete from public.teen_group_members where user_id = p_uid;
  update public.teen_groups set created_by = null where created_by = p_uid;
  delete from public.teen_friendships where p_uid in (user_lo, user_hi);
  delete from public.teen_blocks where p_uid in (blocker_id, blocked_id);
  delete from public.teen_settings where teen_id = p_uid;
  delete from public.teen_profiles where user_id = p_uid;
end;
$$;

revoke execute on function public.anonymize_teen(uuid) from public, anon, authenticated;
