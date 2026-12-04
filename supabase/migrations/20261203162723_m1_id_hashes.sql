-- M1: id_hashes (spec data 3, AC-M1-34, AC-M1-37). HMAC-SHA256 of the normalized register
-- number; the pepper lives only in the app server, never in the DB. No policies and no
-- grants: only decide_verification (security definer) and anonymize_user write it.
-- user_id has no foreign key: anonymize_user may re-key a kept row to a tombstone uuid
-- (orchestrator decision 4, ban evasion).
create table public.id_hashes (
  id uuid primary key default gen_random_uuid(),
  hmac bytea not null unique check (octet_length(hmac) = 32),
  user_id uuid not null unique,
  created_at timestamptz not null default now()
);

alter table public.id_hashes enable row level security;
alter table public.id_hashes force row level security;

revoke all on table public.id_hashes from public, anon, authenticated;
