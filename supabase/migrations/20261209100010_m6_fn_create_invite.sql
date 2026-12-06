-- M6: create_invite() (spec data 8 and 10.5, AC-M6-01). A verified, active Main user who is
-- not a demo account creates one invite link; at most 5 per user (advisory lock per owner,
-- so concurrent calls never pass 5). Errors: not_allowed, not_verified, invite_limit.
-- Returns the code `invite-<10 hex chars>`.
create or replace function public.create_invite()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_code text;
  v_source uuid;
begin
  if v_me is null or public.my_space() is distinct from 'main' or not public.is_active(v_me)
     or exists (select 1 from public.profiles p where p.id = v_me and p.is_demo) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.is_verified(v_me) then
    raise exception 'not_verified' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('invites:' || v_me::text));
  if (select count(*) from public.invite_links i where i.owner_id = v_me) >= 5 then
    raise exception 'invite_limit' using errcode = 'P0001';
  end if;
  v_code := 'invite-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
  insert into public.sources (slug, label, kind, owner_id, created_by)
    values (v_code, 'invite', 'invite', v_me, v_me) returning id into v_source;
  insert into public.invite_links (owner_id, source_id, code) values (v_me, v_source, v_code);
  return v_code;
end;
$$;

revoke execute on function public.create_invite() from public, anon;
grant execute on function public.create_invite() to authenticated;
