-- M5: parent link functions, part 1 (spec data 7, AC-M5-05). The action hashes the parent
-- email (SHA-256 hex of the trimmed lower-case address) and the one-time token; the email
-- itself is sent by the mailer and never stored. Errors: teen_space_off, not_allowed,
-- teen_limit, invalid_token, expired, email_mismatch, not_verified, under_18.

-- my_email_hash(): hash of the caller's account email, same recipe as the action.
create or replace function public.my_email_hash()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select encode(extensions.digest(lower(btrim(u.email)), 'sha256'), 'hex')
  from auth.users u where u.id = auth.uid();
$$;

revoke execute on function public.my_email_hash() from public, anon, authenticated;

-- refresh_teen_approval(teen): approved_at follows "at least one approved link".
create or replace function public.refresh_teen_approval(p_teen uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.teen_profiles t
    set approved_at = case
      when exists (select 1 from public.parent_links l where l.teen_id = p_teen and l.status = 'approved')
        then coalesce(t.approved_at, now()) end
    where t.user_id = p_teen;
$$;

revoke execute on function public.refresh_teen_approval(uuid) from public, anon, authenticated;

-- create_parent_link(email_hash, token_hash): teen only. A new invite to the same email
-- replaces the old one. At most 2 parents (approved plus open invites) per teen.
create or replace function public.create_parent_link(p_email_hash text, p_token_hash text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
begin
  if not public.teen_enabled() then
    raise exception 'teen_space_off' using errcode = '42501';
  end if;
  if v_me is null or public.my_space() is distinct from 'teen' or not public.is_active(v_me) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform 1 from public.profiles p where p.id = v_me for update;
  update public.parent_links set status = 'expired', token_hash = null, decided_at = now()
    where teen_id = v_me and status = 'invited'
      and (expires_at < now() or parent_email_hash = p_email_hash);
  if (select count(*) from public.parent_links l
      where l.teen_id = v_me and l.status in ('invited', 'approved')) >= 2 then
    raise exception 'teen_limit' using errcode = 'P0001';
  end if;
  insert into public.parent_links (teen_id, parent_email_hash, token_hash)
    values (v_me, p_email_hash, p_token_hash)
    returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.create_parent_link(text, text) from public, anon;
grant execute on function public.create_parent_link(text, text) to authenticated;

-- revoke_parent_link(id): the teen, the parent or staff. The teen loses posting rights
-- again when no approved link is left.
create or replace function public.revoke_parent_link(p_link uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_link public.parent_links;
begin
  select * into v_link from public.parent_links where id = p_link for update;
  if v_link.id is null or v_link.status not in ('invited', 'approved')
     or not (public.is_staff() or (public.teen_enabled() and auth.uid() in (v_link.teen_id, v_link.parent_id))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.parent_links
    set status = 'revoked', token_hash = null, decided_at = now(),
        revoke_reason = case when auth.uid() = v_link.teen_id then 'teen'
                             when auth.uid() = v_link.parent_id then 'parent' else 'staff' end
    where id = p_link;
  perform public.refresh_teen_approval(v_link.teen_id);
end;
$$;

revoke execute on function public.revoke_parent_link(uuid) from public, anon;
grant execute on function public.revoke_parent_link(uuid) to authenticated;
