-- M1 (orchestrator decision 1): staff powers need AAL2 (TOTP) in the database too, not
-- only in the app guard. has_role('moderator'|'admin') is now true only when the caller's
-- JWT carries aal = 'aal2'. is_staff() calls has_role('moderator'), so every staff read
-- (queues, profiles, sanctions, roles), every staff write policy and every staff-only
-- security definer function (write_audit, decide_verification, ...) inherits the rule.
-- has_role('user') is unchanged. The service role bypasses RLS and has no auth.uid(), so
-- it is not affected.
create or replace function public.has_role(r text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and (ur.role = r or r = 'user' or (r = 'moderator' and ur.role = 'admin'))
  )
  and (r = 'user' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
$$;

revoke execute on function public.has_role(text) from public, anon;
grant execute on function public.has_role(text) to authenticated, service_role;
