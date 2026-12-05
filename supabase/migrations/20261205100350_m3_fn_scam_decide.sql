-- M3: decide_scam_report (spec data 5, AC-M3-14, AC-M3-08). Staff only (aal2), reason
-- required, not on an own report, only open reports. Writes an audit row, notifies the
-- reporter (report_outcome) and, on uphold, the accused profile (system). The trigger
-- recomputes the accused's trust score whenever an upheld state starts or ends.
create or replace function public.decide_scam_report(p_id uuid, p_decision text, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.scam_reports%rowtype;
begin
  if not public.is_staff() then
    raise exception 'decide_scam_report: staff only' using errcode = '42501';
  end if;
  if p_decision not in ('uphold', 'dismiss') or char_length(btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'decide_scam_report: invalid decision' using errcode = '22023';
  end if;
  select * into r from public.scam_reports where id = p_id for update;
  if not found or r.status <> 'open' then
    raise exception 'decide_scam_report: not open' using errcode = 'P0002';
  end if;
  if r.reporter_id = auth.uid() or r.subject_profile_id = auth.uid() then
    raise exception 'decide_scam_report: own report' using errcode = '42501';
  end if;

  update public.scam_reports
    set status = case p_decision when 'uphold' then 'upheld' else 'dismissed' end,
        decided_by = auth.uid(), decided_at = now(), decision_reason = btrim(p_reason)
    where id = p_id;
  perform public.write_audit('decide_scam_report', 'scam_report', p_id::text,
    jsonb_build_object('decision', p_decision), null);
  perform public.notify(r.reporter_id, 'report_outcome', null, 'scam', p_id);
  if p_decision = 'uphold' then
    perform public.notify(r.subject_profile_id, 'system', null, 'scam', p_id);
  end if;
end;
$$;

revoke execute on function public.decide_scam_report(uuid, text, text) from public, anon;
grant execute on function public.decide_scam_report(uuid, text, text) to authenticated;

create or replace function public.trust_on_scam()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.subject_profile_id is not null and new.status is distinct from old.status
     and 'upheld' in (new.status, old.status) then
    perform public.compute_trust_score(new.subject_profile_id);
  end if;
  return null;
end;
$$;

revoke execute on function public.trust_on_scam() from public, anon, authenticated;

create trigger trust_on_scam after update on public.scam_reports
  for each row execute function public.trust_on_scam();
