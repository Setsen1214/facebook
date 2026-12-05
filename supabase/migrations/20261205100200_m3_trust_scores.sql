-- M3: trust_scores (spec data 5, AC-M3-07, AC-M3-08). One row per user, written only by
-- compute_trust_score() (security definer, called from triggers in the same transaction).
-- Main users read every row: the score and its breakdown are public by design.
create table public.trust_scores (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  breakdown jsonb not null,
  computed_at timestamptz not null default now()
);

alter table public.trust_scores enable row level security;
alter table public.trust_scores force row level security;

revoke all on table public.trust_scores from public, anon, authenticated;
grant select on table public.trust_scores to authenticated;

create policy trust_scores_select_main on public.trust_scores for select to authenticated
  using (user_id = auth.uid() or public.is_staff() or coalesce(public.my_space() = 'main', false));
