-- M1: has_active_sanction(uid) and my_session_state() (orchestrator decision 3, AC-M1-20a).
-- A suspend or ban that is not lifted and is in force blocks every session, including the
-- restricted session of a deactivated (deletion pending) account. The proxy and the login
-- service read the caller's state in one call.
create or replace function public.has_active_sanction(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_sanctions s
    where s.user_id = uid
      and s.lifted_at is null
      and s.starts_at <= now()
      and (s.ends_at is null or s.ends_at > now())
  );
$$;

revoke execute on function public.has_active_sanction(uuid) from public, anon, authenticated;
grant execute on function public.has_active_sanction(uuid) to service_role;

-- The caller's own space, status, role and sanction flag. Null fields when there is no
-- profile. The proxy reads it once per request (session rules and admin gate).
create or replace function public.my_session_state()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'space', p.space,
    'status', p.status,
    'role', coalesce(ur.role, 'user'),
    'sanctioned', public.has_active_sanction(auth.uid())
  )
  from (select 1) one
  left join public.profiles p on p.id = auth.uid()
  left join public.user_roles ur on ur.user_id = auth.uid();
$$;

revoke execute on function public.my_session_state() from public, anon;
grant execute on function public.my_session_state() to authenticated;
