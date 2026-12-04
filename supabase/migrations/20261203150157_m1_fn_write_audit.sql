-- M1: write_audit(action, target_type, target_id, details, actor) (spec data 10.5, AC-M1-18).
-- Authenticated callers must be staff; their actor id is always auth.uid().
-- The service role (cron, seed, whitelisted admin services) may pass p_actor.
create or replace function public.write_audit(
  p_action text,
  p_target_type text,
  p_target_id text default null,
  p_details jsonb default '{}'::jsonb,
  p_actor uuid default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := p_actor;
  v_id uuid;
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    if not public.is_staff() then
      raise exception 'write_audit: staff only' using errcode = '42501';
    end if;
    v_actor := auth.uid();
  end if;

  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (v_actor, p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb))
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.write_audit(text, text, text, jsonb, uuid) from public, anon;
grant execute on function public.write_audit(text, text, text, jsonb, uuid)
  to authenticated, service_role;
