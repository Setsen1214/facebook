-- M1: source_visits (spec data 3, AC-M1-25). One counter per source per day
-- (Asia/Ulaanbaatar). No client access: only record_source_visit() writes it and the
-- stats view (Part E) reads it.
create table public.source_visits (
  source_id uuid not null references public.sources (id) on delete cascade,
  day date not null,
  count integer not null default 0 check (count >= 0),
  primary key (source_id, day)
);

alter table public.source_visits enable row level security;
alter table public.source_visits force row level security;

revoke all on table public.source_visits from public, anon, authenticated;
