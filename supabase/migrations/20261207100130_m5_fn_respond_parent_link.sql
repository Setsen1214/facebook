-- M5: parent link functions, part 2 (spec data 7, AC-M5-05..07). The parent must be signed
-- in as an active, ID-verified Main user aged 18+ whose account email matches the invite.
-- The token works once (cleared on any decision). Accepting needs the guardian consent and
-- the birthdate attestation; a parent links at most 5 teens and a teen at most 2 parents.

-- check_parent_token(token_hash): the open link for the caller, or a stable error.
create or replace function public.check_parent_token(p_token_hash text)
returns public.parent_links
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_link public.parent_links;
  v_why text;
begin
  if not public.teen_enabled() then
    raise exception 'teen_space_off' using errcode = '42501';
  end if;
  select * into v_link from public.parent_links
    where token_hash = p_token_hash and status = 'invited' for update;
  if v_link.id is null then
    raise exception 'invalid_token' using errcode = 'P0002';
  elsif v_link.expires_at < now() then
    raise exception 'expired' using errcode = 'P0001';
  end if;
  v_why := public.can_be_parent(auth.uid());
  if v_why is not null then
    raise exception '%', v_why using errcode = '42501';
  elsif public.my_email_hash() is distinct from v_link.parent_email_hash then
    raise exception 'email_mismatch' using errcode = '42501';
  end if;
  return v_link;
end;
$$;

revoke execute on function public.check_parent_token(text) from public, anon, authenticated;

-- parent_link_preview(token_hash): what the parent attests (teen display name, birthdate).
create or replace function public.parent_link_preview(p_token_hash text)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select jsonb_build_object('link_id', l.id, 'display_name', t.display_name,
    'birthdate', pp.birthdate, 'expires_at', l.expires_at)
  from public.check_parent_token(p_token_hash) l
  join public.teen_profiles t on t.user_id = l.teen_id
  join public.profile_private pp on pp.user_id = l.teen_id;
$$;

revoke execute on function public.parent_link_preview(text) from public, anon;
grant execute on function public.parent_link_preview(text) to authenticated;

create or replace function public.respond_parent_link(
  p_token_hash text, p_accept boolean, p_attest boolean, p_consent_version text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_link public.parent_links := public.check_parent_token(p_token_hash);
begin
  if not coalesce(p_accept, false) then
    update public.parent_links
      set status = 'rejected', parent_id = v_me, token_hash = null, parent_email_hash = null, decided_at = now()
      where id = v_link.id;
    return v_link.id;
  end if;
  if not coalesce(p_attest, false) or char_length(btrim(coalesce(p_consent_version, ''))) = 0 then
    raise exception 'attestation_required' using errcode = '22023';
  end if;
  perform 1 from public.profiles p where p.id in (v_me, v_link.teen_id) order by p.id for update;
  if exists (select 1 from public.parent_links l
             where l.teen_id = v_link.teen_id and l.parent_id = v_me and l.status = 'approved') then
    raise exception 'already_linked' using errcode = 'P0001';
  elsif (select count(*) from public.parent_links l where l.parent_id = v_me and l.status = 'approved') >= 5 then
    raise exception 'parent_limit' using errcode = 'P0001';
  elsif (select count(*) from public.parent_links l where l.teen_id = v_link.teen_id and l.status = 'approved') >= 2 then
    raise exception 'teen_limit' using errcode = 'P0001';
  end if;
  update public.parent_links
    set status = 'approved', parent_id = v_me, birthdate_attested = true, approved_at = now(),
        decided_at = now(), token_hash = null, parent_email_hash = null
    where id = v_link.id;
  insert into public.consents (user_id, kind, version) values (v_me, 'guardian', left(btrim(p_consent_version), 40));
  perform public.refresh_teen_approval(v_link.teen_id);
  return v_link.id;
end;
$$;

revoke execute on function public.respond_parent_link(text, boolean, boolean, text) from public, anon;
grant execute on function public.respond_parent_link(text, boolean, boolean, text) to authenticated;
