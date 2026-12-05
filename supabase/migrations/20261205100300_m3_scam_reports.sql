-- M3: scam_reports (spec data 5, AC-M3-09..11). Filed only through submit_scam_report()
-- (verified reporter, consent, 1-5 evidence images). The reporter reads own rows; staff
-- read all; anon reads nothing (public check goes through scam_public and scam_check()).
-- A phone subject is stored only as HMAC-SHA256 bytes; the pepper never reaches the DB.
-- reporter_id has no foreign key: anonymization replaces it with a tombstone uuid.
create table public.scam_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid(),
  subject_kind text not null check (subject_kind in ('username', 'phone', 'profile')),
  subject_username text check (char_length(subject_username) <= 60),
  subject_profile_id uuid references public.profiles (id) on delete set null,
  subject_phone_hmac bytea check (subject_phone_hmac is null or length(subject_phone_hmac) = 32),
  scam_type text not null
    check (scam_type in ('fake_listing', 'non_delivery', 'fake_payment', 'impersonation', 'other')),
  description text not null check (char_length(btrim(description)) between 20 and 2000),
  status text not null default 'open' check (status in ('open', 'upheld', 'dismissed')),
  decided_by uuid,
  decision_reason text check (char_length(decision_reason) <= 500),
  decided_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check ((subject_kind = 'phone') = (subject_phone_hmac is not null)),
  check (subject_kind = 'phone' or subject_username is not null or subject_profile_id is not null)
);

create index scam_reports_queue_idx on public.scam_reports (status, created_at);
create index scam_reports_reporter_idx on public.scam_reports (reporter_id, created_at desc);
create index scam_reports_profile_idx on public.scam_reports (subject_profile_id) where status = 'upheld';
create index scam_reports_username_idx on public.scam_reports (lower(subject_username)) where status = 'upheld';
create index scam_reports_phone_idx on public.scam_reports (subject_phone_hmac) where status = 'upheld';

alter table public.scam_reports enable row level security;
alter table public.scam_reports force row level security;

revoke all on table public.scam_reports from public, anon, authenticated;
grant select (id, reporter_id, subject_kind, subject_username, subject_profile_id, scam_type,
  description, status, decided_at, created_at) on table public.scam_reports to authenticated;

create policy scam_reports_select_own_or_staff on public.scam_reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_staff());
