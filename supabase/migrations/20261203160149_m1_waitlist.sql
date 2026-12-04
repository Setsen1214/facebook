-- M1: waitlist_entries (spec data 3, spec 6.1 `waitlist` consent, AC-M1-23, AC-M1-21).
-- Visitors have no account, so the row itself is the consent proof (version + time).
-- Insert only through the service client after the IP rate limit. Admins read and delete.
create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null unique check (char_length(email) between 3 and 254),
  ref_source text check (ref_source ~ '^[a-z0-9-]{2,40}$'),
  consent_version text not null check (char_length(btrim(consent_version)) between 1 and 40),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index waitlist_entries_ref_idx on public.waitlist_entries (ref_source);

alter table public.waitlist_entries enable row level security;
alter table public.waitlist_entries force row level security;

revoke all on table public.waitlist_entries from public, anon, authenticated;
grant select, delete on table public.waitlist_entries to authenticated;

create policy waitlist_entries_select_admin
  on public.waitlist_entries for select to authenticated
  using (public.has_role('admin'));

create policy waitlist_entries_delete_admin
  on public.waitlist_entries for delete to authenticated
  using (public.has_role('admin'));
