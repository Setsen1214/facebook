-- M1: profile_private (spec data 3). Birthdate is immutable (m1_trg_birthdate).
-- Select: owner. Staff read through view profile_private_staff; birthdate is admin only.
-- Insert: signup trigger only. No client update; last_login_at is set by touch_login().
create table public.profile_private (
  user_id uuid primary key references auth.users (id) on delete cascade,
  birthdate date not null,
  ref_source text check (ref_source ~ '^[a-z0-9-]{2,40}$'),
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.profile_private is
  'Private account data. Deleted at anonymization. No IP address is stored.';

alter table public.profile_private enable row level security;
alter table public.profile_private force row level security;

revoke all on table public.profile_private from public, anon, authenticated;
grant select on table public.profile_private to authenticated;

create policy profile_private_select_own
  on public.profile_private
  for select
  to authenticated
  using (user_id = auth.uid());

-- Staff view. Owned by postgres, so it reads past RLS; the where clause limits it to staff.
create view public.profile_private_staff
with (security_barrier = true)
as
  select
    pp.user_id,
    case when public.has_role('admin') then pp.birthdate end as birthdate,
    pp.ref_source,
    pp.last_login_at,
    pp.created_at
  from public.profile_private pp
  where public.is_staff();

revoke all on table public.profile_private_staff from public, anon, authenticated;
grant select on table public.profile_private_staff to authenticated;
