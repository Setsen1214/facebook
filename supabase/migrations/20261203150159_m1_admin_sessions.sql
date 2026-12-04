-- M1: admin_sessions (spec data 3, AC-M1-16). Staff inactivity tracking (8 h).
-- No client access: read and written by the proxy through the service client.
create table public.admin_sessions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  aal2_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.admin_sessions enable row level security;
alter table public.admin_sessions force row level security;

revoke all on table public.admin_sessions from public, anon, authenticated;
