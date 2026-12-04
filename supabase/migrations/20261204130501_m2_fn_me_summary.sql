-- M2: me_summary() (orchestrator fix: one query for the Main layout instead of three).
-- The caller's own profile summary, space, is_verified (badge and create gate are the same
-- rule, AC-M1-29, AC-M1-40) and unread notification count (AC-M2-17). Security invoker:
-- RLS applies, so only own rows are read. Null when the caller has no profile.
create or replace function public.me_summary()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'handle', p.handle,
    'display_name', p.display_name,
    'avatar_path', p.avatar_path,
    'space', p.space,
    'verified', public.is_verified(p.id),
    'unread', (select count(*) from public.notifications n
               where n.user_id = p.id and n.read_at is null)
  )
  from public.profiles p
  where p.id = auth.uid();
$$;

revoke execute on function public.me_summary() from public, anon;
grant execute on function public.me_summary() to authenticated;
