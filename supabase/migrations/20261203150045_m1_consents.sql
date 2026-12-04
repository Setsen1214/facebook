-- M1: consents (spec data 3, spec 6.1, AC-M1-22). Insert-only proof of consent.
-- No IP address column by design. No foreign key: anonymization replaces user_id
-- with a tombstone uuid and keeps the row for 1 year as legal proof.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null check (kind in (
    'terms', 'privacy', 'cross_border', 'id_verification', 'guardian',
    'scam_report', 'outlet_application', 'waitlist'
  )),
  version text not null check (char_length(btrim(version)) between 1 and 40),
  granted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index consents_user_kind_idx on public.consents (user_id, kind, granted_at desc);

alter table public.consents enable row level security;
alter table public.consents force row level security;

revoke all on table public.consents from public, anon, authenticated;
grant select on table public.consents to authenticated;
grant insert (user_id, kind, version) on table public.consents to authenticated;

create policy consents_select_own_or_admin
  on public.consents
  for select
  to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));

create policy consents_insert_own
  on public.consents
  for insert
  to authenticated
  with check (user_id = auth.uid());
