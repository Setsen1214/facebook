-- M5: decide_teen_content (spec features M5, AC-M5-12, AC-M5-13). Staff only (aal2), reason
-- required, audited. Posts: approve -> visible, reject -> removed, hide -> hidden.
-- Groups: approve -> active, reject -> rejected. Comments: hide -> hidden.
create or replace function public.decide_teen_content(p_type text, p_id uuid, p_decision text, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_staff() then
    raise exception 'decide_teen_content: staff only' using errcode = '42501';
  end if;
  if char_length(v_reason) = 0 or char_length(v_reason) > 500 then
    raise exception 'decide_teen_content: reason required' using errcode = '22023';
  end if;
  if p_type = 'post' and p_decision in ('approve', 'reject', 'hide') then
    update public.teen_posts
      set status = case p_decision when 'approve' then 'visible' when 'reject' then 'removed' else 'hidden' end,
          moderation_reason = case when p_decision = 'approve' then null else v_reason end
      where id = p_id;
  elsif p_type = 'group' and p_decision in ('approve', 'reject') then
    update public.teen_groups
      set status = case p_decision when 'approve' then 'active' else 'rejected' end,
          moderation_reason = case when p_decision = 'approve' then null else v_reason end
      where id = p_id;
  elsif p_type = 'comment' and p_decision = 'hide' then
    update public.teen_comments set status = 'hidden', moderation_reason = v_reason where id = p_id;
  else
    raise exception 'decide_teen_content: unsupported decision' using errcode = '22023';
  end if;
  if not found then
    raise exception 'decide_teen_content: not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('teen_content_decided', 'teen_' || p_type, p_id::text,
    jsonb_build_object('decision', p_decision, 'reason', v_reason), null);
end;
$$;

revoke execute on function public.decide_teen_content(text, uuid, text, text) from public, anon;
grant execute on function public.decide_teen_content(text, uuid, text, text) to authenticated;
