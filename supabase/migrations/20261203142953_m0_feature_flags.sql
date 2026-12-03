-- M0: feature flags (spec data 2, AC-M0-13).
-- Select: authenticated. No client writes; the admin service (service role) writes with audit.
create table public.feature_flags (
  name text primary key check (name ~ '^[a-z][a-z0-9_]{1,62}$'),
  enabled boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.feature_flags is
  'Runtime feature flags. The DB value wins over the env default (src/config/flags.ts).';

alter table public.feature_flags enable row level security;
alter table public.feature_flags force row level security;

revoke all on table public.feature_flags from public, anon, authenticated;
grant select on table public.feature_flags to authenticated;

create policy feature_flags_select_authenticated
  on public.feature_flags
  for select
  to authenticated
  using (true);

insert into public.feature_flags (name, enabled)
values ('teen_space', false)
on conflict (name) do nothing;
