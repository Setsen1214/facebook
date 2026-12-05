-- M3: submit_scam_report (spec data 5, AC-M3-09, AC-M3-10). Verified, active Main
-- reporter; consent recorded as a consents row (scam_report); 1-5 evidence objects that
-- the caller already uploaded to scam-evidence/<id>/ (checked against storage.objects
-- owner). A username or profile subject is linked to the profile with that handle when
-- one exists, so the accused can respond. The phone arrives as HMAC bytes only. The
-- service generates p_id (the evidence folder) and applies the 5/day rate limit.
create or replace function public.submit_scam_report(
  p_id uuid, p_subject_kind text, p_handle text, p_phone_hmac bytea, p_scam_type text,
  p_description text, p_paths text[], p_consent_version text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_profile uuid;
  v_n int := coalesce(array_length(p_paths, 1), 0);
begin
  if v_me is null or coalesce(public.my_space(), '') <> 'main' or not public.is_active(v_me) then
    raise exception 'submit_scam_report: not_allowed' using errcode = '42501';
  end if;
  if not public.is_verified(v_me) then
    raise exception 'submit_scam_report: not_verified' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_consent_version, ''))) = 0 then
    raise exception 'submit_scam_report: consent required' using errcode = '22023';
  end if;
  if v_n < 1 or v_n > 5 or exists (
    select 1 from unnest(p_paths) as x(path)
    where x.path !~ ('^' || p_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')
       or not exists (select 1 from storage.objects o
                      where o.bucket_id = 'scam-evidence' and o.name = x.path
                        and o.owner_id = v_me::text)
  ) then
    raise exception 'submit_scam_report: evidence required' using errcode = '22023';
  end if;
  if p_subject_kind in ('username', 'profile') then
    select p.id into v_profile from public.profiles p
      where lower(p.handle::text) = lower(btrim(p_handle)) and p.status <> 'deleted';
    if p_subject_kind = 'profile' and v_profile is null then
      raise exception 'submit_scam_report: subject not found' using errcode = 'P0002';
    end if;
    if v_profile = v_me then
      raise exception 'submit_scam_report: not_allowed' using errcode = '42501';
    end if;
  end if;

  insert into public.scam_reports (id, reporter_id, subject_kind, subject_username,
    subject_profile_id, subject_phone_hmac, scam_type, description)
  values (p_id, v_me, p_subject_kind,
    case when p_subject_kind = 'username' then btrim(p_handle) end, v_profile,
    case when p_subject_kind = 'phone' then p_phone_hmac end, p_scam_type, btrim(p_description));
  insert into public.scam_evidence (report_id, path) select p_id, x from unnest(p_paths) as x;
  insert into public.consents (user_id, kind, version) values (v_me, 'scam_report', btrim(p_consent_version));
  return p_id;
end;
$$;

revoke execute on function public.submit_scam_report(uuid, text, text, bytea, text, text, text[], text)
  from public, anon;
grant execute on function public.submit_scam_report(uuid, text, text, bytea, text, text, text[], text)
  to authenticated;
