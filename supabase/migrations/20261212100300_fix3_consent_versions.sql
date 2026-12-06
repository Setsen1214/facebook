-- Launch fix N3: every consent row must carry the current version of its text.
-- consent_versions mirrors src/config/consent-versions.ts (tests/unit/config/consent-versions-sql.test.ts
-- keeps both equal). When a text changes, bump both in the same change.
-- A signup with an old or invented version is rejected (consent_version_invalid aborts the
-- auth insert through handle_new_user), and so is any later consent insert.
create table public.consent_versions (
  kind text primary key,
  version text not null check (char_length(version) between 1 and 40),
  updated_at timestamptz not null default now()
);

comment on table public.consent_versions is
  'Current version of each consent text. Written only by migrations.';

alter table public.consent_versions enable row level security;
alter table public.consent_versions force row level security;
revoke all on table public.consent_versions from public, anon, authenticated;

insert into public.consent_versions (kind, version) values
  ('terms', '2026-12-draft'),
  ('privacy', '2026-12-draft'),
  ('cross_border', '2026-12-draft-2'),
  ('id_verification', '2026-12-draft'),
  ('guardian', '2026-12-draft'),
  ('scam_report', '2026-12-draft'),
  ('outlet_application', '2026-12-draft'),
  ('waitlist', '2026-12-draft');

create or replace function public.check_consent_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.consent_versions v where v.kind = new.kind and v.version = new.version
  ) then
    raise exception 'consent_version_invalid' using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_consent_version() from public, anon, authenticated;

create trigger trg_consents_version before insert on public.consents
  for each row execute function public.check_consent_version();
