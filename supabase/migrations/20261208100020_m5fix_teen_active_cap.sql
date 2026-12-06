-- M5 follow-up: TEEN_SIGNUP_CAP counts currently active teen-space accounts (spec 6). The
-- cap is a launch throttle tied to moderation staffing, so deleted, deactivated, banned,
-- promoted (now Main) and demo accounts do not use a slot. The cap value still comes from
-- env TEEN_SIGNUP_CAP (set_teen_signup_cap, unchanged). The running count column goes.
alter table public.teen_signup_state drop column count;

create or replace function public.teen_active_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.profiles p
  where p.space = 'teen' and p.status not in ('deleted', 'deactivated', 'banned')
    and not p.is_demo and not public.is_banned(p.id);
$$;

revoke execute on function public.teen_active_count() from public, anon, authenticated;
grant execute on function public.teen_active_count() to service_role;

-- take_teen_signup_slot(): raises teen_cap_reached when the active count has reached the
-- cap. A transaction-level advisory lock serializes concurrent teen signups (held until the
-- auth insert commits), so racing signups never pass the cap. Called by the signup trigger
-- before the new profile row exists.
create or replace function public.take_teen_signup_slot()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('teen_signup_slot'));
  if public.teen_active_count() >= (select s.cap from public.teen_signup_state s where s.id) then
    raise exception 'teen_cap_reached' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.take_teen_signup_slot() from public, anon, authenticated;

create or replace function public.teen_signup_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select public.teen_active_count() < s.cap from public.teen_signup_state s where s.id), false);
$$;

revoke execute on function public.teen_signup_open() from public, anon, authenticated;
grant execute on function public.teen_signup_open() to service_role;
