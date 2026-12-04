-- M2: decide_report and report_details (spec data 10.5, AC-M2-19, AC-M2-21). Staff only
-- (aal2), reason required, not on an own report. Upholding may hide or remove the
-- content through moderate_content(). The reporter gets a report_outcome notification.
create or replace function public.decide_report(
  p_id uuid, p_decision text, p_reason text, p_content_action text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.reports%rowtype;
begin
  if not public.is_staff() then
    raise exception 'decide_report: staff only' using errcode = '42501';
  end if;
  if p_decision not in ('uphold', 'dismiss') or char_length(btrim(coalesce(p_reason, ''))) = 0
     or (p_content_action is not null and (p_decision <> 'uphold' or p_content_action not in ('hide', 'remove'))) then
    raise exception 'decide_report: invalid decision' using errcode = '22023';
  end if;
  select * into r from public.reports where id = p_id for update;
  if not found or r.status <> 'open' then
    raise exception 'decide_report: not open' using errcode = 'P0002';
  end if;
  if r.reporter_id = auth.uid() then
    raise exception 'decide_report: own report' using errcode = '42501';
  end if;

  update public.reports
    set status = case p_decision when 'uphold' then 'upheld' else 'dismissed' end,
        decided_by = auth.uid(), decided_at = now(), decision_reason = btrim(p_reason)
    where id = p_id;
  if p_content_action is not null then
    perform public.moderate_content(r.target_type, r.target_id, p_content_action, p_reason, p_id);
  end if;
  perform public.write_audit('decide_report', 'report', p_id::text,
    jsonb_build_object('decision', p_decision, 'content_action', p_content_action), null);
  perform public.notify(r.reporter_id, 'report_outcome', null, 'report', p_id);
end;
$$;

-- Staff view of one report with the fields not granted to clients.
create or replace function public.report_details(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'report_details: staff only' using errcode = '42501';
  end if;
  return (select to_jsonb(r) from public.reports r where r.id = p_id);
end;
$$;

revoke execute on function public.decide_report(uuid, text, text, text) from public, anon;
grant execute on function public.decide_report(uuid, text, text, text) to authenticated;
revoke execute on function public.report_details(uuid) from public, anon;
grant execute on function public.report_details(uuid) to authenticated;
