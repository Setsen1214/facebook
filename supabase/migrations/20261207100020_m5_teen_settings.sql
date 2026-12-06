-- M5: teen_settings (spec data 7, AC-M5-14). One row per teen, created by the signup
-- trigger. Read by the teen, the teen's linked parents (policy in m5_fn_is_parent_of) and
-- staff. No direct writes: update_teen_settings() lets a parent change any value and the
-- teen only tighten (true -> false), never loosen.
create table public.teen_settings (
  teen_id uuid primary key references public.profiles (id) on delete cascade,
  friend_requests_allowed boolean not null default true,
  group_join_allowed boolean not null default true,
  dm_allowed boolean not null default true,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.teen_settings enable row level security;
alter table public.teen_settings force row level security;

revoke all on table public.teen_settings from public, anon, authenticated;
grant select on table public.teen_settings to authenticated;

create policy teen_settings_select_own_or_staff on public.teen_settings for select to authenticated
  using (public.is_staff() or (public.teen_enabled() and teen_id = auth.uid()));
