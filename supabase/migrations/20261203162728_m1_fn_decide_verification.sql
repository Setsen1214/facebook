-- M1: decide_verification (spec data 10.5, AC-M1-34..38). Staff only (aal2 via is_staff),
-- never on their own request. The HMAC of the register number is computed in the app
-- (pepper not in the DB) and passed in. A duplicate HMAC held by another user (or by a
-- tombstone with a kept ban, decision 4) flags the request and returns 'duplicate'
-- without raising, so the flag is kept and the user stays unverified.
-- Returns jsonb { result: approved|rejected|duplicate, locked, user_id }.
create or replace function public.decide_verification(
  p_request uuid, p_decision text, p_reason_code text default null,
  p_reason_note text default null, p_hmac bytea default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.verification_requests;
  v_holder uuid;
  v_count int;
begin
  if not public.is_staff() then
    raise exception 'decide_verification: staff only' using errcode = '42501';
  end if;
  select * into r from public.verification_requests where id = p_request for update;
  if not found or r.status <> 'pending' or r.submitted_at is null then
    raise exception 'decide_verification: no pending request' using errcode = 'P0002';
  end if;
  if r.user_id = auth.uid() then
    raise exception 'decide_verification: own request' using errcode = '42501';
  end if;

  if p_decision = 'approve' then
    if p_hmac is null or octet_length(p_hmac) <> 32 then
      raise exception 'decide_verification: hmac required' using errcode = '22023';
    end if;
    select user_id into v_holder from public.id_hashes where hmac = p_hmac;
    if v_holder is not null and v_holder <> r.user_id then
      update public.verification_requests set flagged_duplicate = true where id = r.id;
      perform public.write_audit('verification_duplicate', 'verification_request', r.id::text,
        jsonb_build_object('holder_is_tombstone',
          not exists (select 1 from public.profiles p where p.id = v_holder)), null);
      return jsonb_build_object('result', 'duplicate', 'locked', false, 'user_id', r.user_id);
    end if;
    insert into public.id_hashes (hmac, user_id) values (p_hmac, r.user_id)
      on conflict (user_id) do update set hmac = excluded.hmac, created_at = now();
    insert into public.verifications (user_id, verified, verified_at, reviewer_id, method)
      values (r.user_id, true, now(), auth.uid(), 'manual_id')
      on conflict (user_id) do update set verified = true, verified_at = now(),
        reviewer_id = auth.uid(), method = 'manual_id', reason = null, updated_at = now();
    update public.verification_requests
      set status = 'approved', decided_at = now(), reviewer_id = auth.uid(),
          front_path = null, selfie_path = null
      where id = r.id;
    perform public.write_audit('verification_approve', 'verification_request', r.id::text,
      jsonb_build_object('user_id', r.user_id), null);
    return jsonb_build_object('result', 'approved', 'locked', false, 'user_id', r.user_id);
  elsif p_decision = 'reject' then
    if p_reason_code is null or p_reason_code not in ('blurry', 'mismatch', 'expired', 'other')
       or (p_reason_code = 'other' and coalesce(btrim(p_reason_note), '') = '') then
      raise exception 'decide_verification: reason required' using errcode = '22023';
    end if;
    insert into public.verifications (user_id, rejection_count, reason, locked)
      values (r.user_id, 1, p_reason_code, false)
      on conflict (user_id) do update set rejection_count = public.verifications.rejection_count + 1,
        reason = p_reason_code, updated_at = now()
      returning rejection_count into v_count;
    update public.verifications set locked = (v_count >= 3) where user_id = r.user_id;
    update public.verification_requests
      set status = 'rejected', decided_at = now(), reviewer_id = auth.uid(),
          reason_code = p_reason_code, reason_note = nullif(btrim(p_reason_note), ''),
          front_path = null, selfie_path = null
      where id = r.id;
    perform public.write_audit('verification_reject', 'verification_request', r.id::text,
      jsonb_build_object('user_id', r.user_id, 'reason_code', p_reason_code, 'locked', v_count >= 3), null);
    return jsonb_build_object('result', 'rejected', 'locked', v_count >= 3, 'user_id', r.user_id);
  end if;
  raise exception 'decide_verification: bad decision' using errcode = '22023';
end;
$$;

revoke execute on function public.decide_verification(uuid, text, text, text, bytea) from public, anon;
grant execute on function public.decide_verification(uuid, text, text, text, bytea) to authenticated;
