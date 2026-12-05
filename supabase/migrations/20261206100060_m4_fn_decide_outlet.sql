-- M4: decide_outlet (spec features M4 decideOutlet, AC-M4-01, AC-M4-02, AC-M4-11). Staff
-- only (aal2), never on an own application. A pending outlet is approved (owner
-- membership created) or rejected (reason required); an approved outlet can be
-- suspended (reason required). cert_path is nulled at the decision; the admin service
-- deletes the file right after. Audit row and a notification to the applicant.
create or replace function public.decide_outlet(p_id uuid, p_decision text, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  o public.outlets%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_status text := case p_decision when 'approve' then 'approved' when 'reject' then 'rejected'
                                   when 'suspend' then 'suspended' end;
begin
  if not public.is_staff() then
    raise exception 'decide_outlet: staff only' using errcode = '42501';
  end if;
  if v_status is null or (p_decision <> 'approve' and v_reason is null) then
    raise exception 'decide_outlet: invalid decision' using errcode = '22023';
  end if;
  select * into o from public.outlets where id = p_id for update;
  if not found or (p_decision = 'suspend') <> (o.status = 'approved')
     or (p_decision <> 'suspend' and o.status <> 'pending') then
    raise exception 'decide_outlet: not pending' using errcode = 'P0002';
  end if;
  if o.applicant_id = auth.uid() then
    raise exception 'decide_outlet: own application' using errcode = '42501';
  end if;

  update public.outlets
    set status = v_status, decided_by = auth.uid(), decided_at = now(), decision_reason = v_reason,
        cert_path = null
    where id = p_id;
  if p_decision = 'approve' then
    insert into public.outlet_members (outlet_id, user_id, role)
    values (p_id, o.applicant_id, 'owner') on conflict (outlet_id, user_id) do nothing;
  end if;
  perform public.write_audit('decide_outlet', 'outlet', p_id::text,
    jsonb_build_object('decision', p_decision), null);
  perform public.notify(o.applicant_id, 'system', null, 'outlet', p_id);
end;
$$;

revoke execute on function public.decide_outlet(uuid, text, text) from public, anon;
grant execute on function public.decide_outlet(uuid, text, text) to authenticated;
