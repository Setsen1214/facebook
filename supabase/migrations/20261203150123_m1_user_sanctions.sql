-- M1: user_sanctions (spec data 3). Suspend or ban, written only by the admin service
-- (service role, with audit). The owner sees kind, reason and end date of their own rows;
-- the acting staff ids (created_by, lifted_by) are not granted to clients.
create table public.user_sanctions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('suspend', 'ban')),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  lifted_by uuid references auth.users (id) on delete set null,
  lifted_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at),
  check (kind = 'suspend' or ends_at is null)
);

create index user_sanctions_user_idx on public.user_sanctions (user_id, starts_at desc);

alter table public.user_sanctions enable row level security;
alter table public.user_sanctions force row level security;

revoke all on table public.user_sanctions from public, anon, authenticated;
grant select (id, user_id, kind, reason, starts_at, ends_at, lifted_at, created_at)
  on table public.user_sanctions to authenticated;

create policy user_sanctions_select_own_or_staff
  on public.user_sanctions
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_staff());
