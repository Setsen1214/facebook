-- M3: respond_scam_report and decide_scam_response (spec data 5, AC-M3-13). The accused
-- (subject_profile_id) answers an upheld report, one open response at a time. Staff
-- accept (the report becomes dismissed, leaves the public check, trust recomputes) or
-- reject, with a reason and an audit row; the author is notified.
create or replace function public.respond_scam_report(p_report uuid, p_kind text, p_body text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.is_active(auth.uid()) or not exists (
    select 1 from public.scam_reports r
    where r.id = p_report and r.status = 'upheld' and r.subject_profile_id = auth.uid()
  ) then
    raise exception 'respond_scam_report: not_allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.scam_responses s where s.report_id = p_report and s.status = 'open') then
    raise exception 'respond_scam_report: already open' using errcode = '23505';
  end if;
  insert into public.scam_responses (report_id, author_id, kind, body)
  values (p_report, auth.uid(), p_kind, btrim(p_body))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.decide_scam_response(p_id uuid, p_decision text, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  s public.scam_responses%rowtype;
begin
  if not public.is_staff() then
    raise exception 'decide_scam_response: staff only' using errcode = '42501';
  end if;
  if p_decision not in ('accept', 'reject') or char_length(btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'decide_scam_response: invalid decision' using errcode = '22023';
  end if;
  select * into s from public.scam_responses where id = p_id for update;
  if not found or s.status <> 'open' then
    raise exception 'decide_scam_response: not open' using errcode = 'P0002';
  end if;
  if s.author_id = auth.uid() then
    raise exception 'decide_scam_response: own response' using errcode = '42501';
  end if;

  update public.scam_responses
    set status = case p_decision when 'accept' then 'accepted' else 'rejected' end,
        decided_by = auth.uid(), decided_at = now(), decision_reason = btrim(p_reason)
    where id = p_id;
  if p_decision = 'accept' then
    update public.scam_reports set status = 'dismissed', decided_by = auth.uid(), decided_at = now()
      where id = s.report_id and status = 'upheld';
  end if;
  perform public.write_audit('decide_scam_response', 'scam_response', p_id::text,
    jsonb_build_object('decision', p_decision, 'report_id', s.report_id), null);
  perform public.notify(s.author_id, 'system', null, 'scam', s.report_id);
end;
$$;

revoke execute on function public.respond_scam_report(uuid, text, text) from public, anon;
grant execute on function public.respond_scam_report(uuid, text, text) to authenticated;
revoke execute on function public.decide_scam_response(uuid, text, text) from public, anon;
grant execute on function public.decide_scam_response(uuid, text, text) to authenticated;
