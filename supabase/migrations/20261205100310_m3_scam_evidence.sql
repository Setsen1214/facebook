-- M3: scam_evidence (spec data 5 and 9, AC-M3-09, AC-M3-16). Paths in the private
-- scam-evidence bucket (<report_id>/<uuid>.<ext>), 1-5 per report, written only by
-- submit_scam_report(). The reporter and staff read the rows; files are opened by staff
-- through signed URLs made by the admin service.
create table public.scam_evidence (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.scam_reports (id) on delete cascade,
  path text not null unique check (char_length(path) <= 300),
  created_at timestamptz not null default now()
);

create index scam_evidence_report_idx on public.scam_evidence (report_id);

alter table public.scam_evidence enable row level security;
alter table public.scam_evidence force row level security;

revoke all on table public.scam_evidence from public, anon, authenticated;
grant select on table public.scam_evidence to authenticated;

create policy scam_evidence_select_reporter_or_staff on public.scam_evidence for select to authenticated
  using (
    public.is_staff()
    or exists (select 1 from public.scam_reports r where r.id = report_id and r.reporter_id = auth.uid())
  );
