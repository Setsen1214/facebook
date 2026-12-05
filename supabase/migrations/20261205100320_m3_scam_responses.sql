-- M3: scam_responses (spec data 5, AC-M3-13). The accused (owner of subject_profile_id)
-- answers an upheld report with a response or an appeal, through respond_scam_report().
-- The author and staff read the rows; the text of an open or accepted response is shown
-- in scam_public. Decisions only through decide_scam_response().
create table public.scam_responses (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.scam_reports (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('response', 'appeal')),
  body text not null check (char_length(btrim(body)) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'accepted', 'rejected')),
  decided_by uuid,
  decision_reason text check (char_length(decision_reason) <= 500),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index scam_responses_one_open_idx on public.scam_responses (report_id) where status = 'open';
create index scam_responses_queue_idx on public.scam_responses (status, created_at);

alter table public.scam_responses enable row level security;
alter table public.scam_responses force row level security;

revoke all on table public.scam_responses from public, anon, authenticated;
grant select on table public.scam_responses to authenticated;

create policy scam_responses_select_author_or_staff on public.scam_responses for select to authenticated
  using (author_id = auth.uid() or public.is_staff());
