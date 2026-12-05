-- M4: apply_outlet (spec features M4 applyOutlet, AC-M4-01). Verified, active Main user;
-- consent recorded (outlet_application); the certificate was already uploaded by the
-- caller to outlet-docs/<p_id>/ (checked against storage.objects owner). One pending
-- application per user (unique index). The service makes p_id and the slug.
create or replace function public.apply_outlet(
  p_id uuid, p_name text, p_slug text, p_description text, p_cert_path text, p_consent_version text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or coalesce(public.my_space(), '') <> 'main' or not public.is_active(v_me) then
    raise exception 'apply_outlet: not_allowed' using errcode = '42501';
  end if;
  if not public.is_verified(v_me) then
    raise exception 'apply_outlet: not_verified' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_consent_version, ''))) = 0 then
    raise exception 'apply_outlet: consent required' using errcode = '22023';
  end if;
  if coalesce(p_cert_path, '') !~ ('^' || p_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$')
     or not exists (select 1 from storage.objects o
                    where o.bucket_id = 'outlet-docs' and o.name = p_cert_path and o.owner_id = v_me::text) then
    raise exception 'apply_outlet: certificate required' using errcode = '22023';
  end if;
  if exists (select 1 from public.outlets o where o.applicant_id = v_me and o.status = 'pending') then
    raise exception 'apply_outlet: pending exists' using errcode = '23505';
  end if;

  insert into public.outlets (id, name, slug, description, cert_path, applicant_id)
  values (p_id, btrim(p_name), p_slug, btrim(p_description), p_cert_path, v_me);
  insert into public.consents (user_id, kind, version) values (v_me, 'outlet_application', btrim(p_consent_version));
  return p_id;
end;
$$;

revoke execute on function public.apply_outlet(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.apply_outlet(uuid, text, text, text, text, text) to authenticated;
