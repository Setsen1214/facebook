-- M3: moderate_content v2 (spec data 5 "staff hide via function", AC-M2-21). Same as the
-- M2 version plus listings: hide and remove set hidden or removed, restore sets active.
-- Staff only (aal2), reason required, moderation_actions plus audit, owner notified.
alter table public.moderation_actions drop constraint moderation_actions_target_type_check;
alter table public.moderation_actions add constraint moderation_actions_target_type_check
  check (target_type in ('post', 'comment', 'business', 'listing'));

create or replace function public.moderate_content(
  p_target_type text, p_target_id uuid, p_action text, p_reason text, p_report uuid default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_status text := case p_action when 'hide' then 'hidden' when 'remove' then 'removed'
                                 when 'restore' then 'visible' end;
  v_reason text := case when p_action = 'restore' then null else btrim(p_reason) end;
  v_owner uuid;
begin
  if not public.is_staff() then
    raise exception 'moderate_content: staff only' using errcode = '42501';
  end if;
  if v_status is null or char_length(btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'moderate_content: action and reason required' using errcode = '22023';
  end if;
  perform set_config('app.moderation', 'on', true);
  if p_target_type = 'post' then
    update public.posts set status = v_status, moderation_reason = v_reason
      where id = p_target_id returning author_id into v_owner;
  elsif p_target_type = 'comment' then
    update public.comments set status = v_status, moderation_reason = v_reason
      where id = p_target_id returning author_id into v_owner;
  elsif p_target_type = 'listing' then
    update public.listings
      set status = case v_status when 'visible' then 'active' else v_status end, moderation_reason = v_reason
      where id = p_target_id returning seller_id into v_owner;
  elsif p_target_type = 'business' then
    update public.businesses set status = v_status, moderation_reason = v_reason
      where id = p_target_id returning owner_id into v_owner;
  else
    raise exception 'moderate_content: unsupported target' using errcode = '22023';
  end if;
  perform set_config('app.moderation', 'off', true);
  if v_owner is null then
    raise exception 'moderate_content: target not found' using errcode = 'P0002';
  end if;

  insert into public.moderation_actions (target_type, target_id, action, reason, actor_id, report_id)
  values (p_target_type, p_target_id, p_action, btrim(p_reason), auth.uid(), p_report);
  perform public.write_audit('moderate_' || p_action, p_target_type, p_target_id::text,
    jsonb_build_object('report_id', p_report), null);
  perform public.notify(v_owner, 'system', null, p_target_type, p_target_id);
end;
$$;

revoke execute on function public.moderate_content(text, uuid, text, text, uuid) from public, anon;
grant execute on function public.moderate_content(text, uuid, text, text, uuid) to authenticated;
