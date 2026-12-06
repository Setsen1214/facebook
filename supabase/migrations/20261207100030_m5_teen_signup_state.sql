-- M5: teen_signup_state (spec data 7, AC-M5-16). One row: teen signups so far and the cap
-- (env TEEN_SIGNUP_CAP, default 50, synced by the register service through
-- set_teen_signup_cap). No client access. The signup trigger takes a slot atomically.
create table public.teen_signup_state (
  id boolean primary key default true check (id),
  count integer not null default 0 check (count >= 0),
  cap integer not null default 50 check (cap >= 0),
  updated_at timestamptz not null default now()
);

insert into public.teen_signup_state (id) values (true) on conflict (id) do nothing;

alter table public.teen_signup_state enable row level security;
alter table public.teen_signup_state force row level security;
revoke all on table public.teen_signup_state from public, anon, authenticated;

-- Service role only (register service). Returns the cap now in force.
create or replace function public.set_teen_signup_cap(p_cap integer)
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  update public.teen_signup_state set cap = greatest(p_cap, 0), updated_at = now()
  where id returning cap;
$$;

revoke execute on function public.set_teen_signup_cap(integer) from public, anon, authenticated;
grant execute on function public.set_teen_signup_cap(integer) to service_role;

-- take_teen_signup_slot(): +1 when below the cap, else raises teen_cap_reached. One UPDATE,
-- so concurrent signups never pass the cap. Called only by the signup trigger.
create or replace function public.take_teen_signup_slot()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update public.teen_signup_state set count = count + 1, updated_at = now()
    where id and count < cap;
  if not found then
    raise exception 'teen_cap_reached' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.take_teen_signup_slot() from public, anon, authenticated;

-- teen_signup_open(): a slot is free. The register service asks before and after a failed
-- signUp (GoTrue hides the trigger error) to show the waiting message (AC-M5-16).
create or replace function public.teen_signup_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.count < s.cap from public.teen_signup_state s where s.id), false);
$$;

revoke execute on function public.teen_signup_open() from public, anon, authenticated;
grant execute on function public.teen_signup_open() to service_role;
