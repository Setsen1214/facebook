-- M6: metrics_daily (spec data 8, AC-M6-17, AC-M6-22). Hourly rollup written only by
-- refresh_metrics(); staff read. Every value comes from metrics_snapshot(day), the same
-- logic admin_metrics() uses (demo rows excluded, Asia/Ulaanbaatar days). d1/d7: of the
-- users whose signup day + N is on or before `day`, the share active on signup day + N.
-- posts_week / active_week: posts and distinct active users of the 7 days ending `day`.
create table public.metrics_daily (
  day date primary key,
  signups integer not null default 0,
  verified integer not null default 0,
  posts integer not null default 0,
  posts_week integer not null default 0,
  active_users integer not null default 0,
  active_week integer not null default 0,
  d1_eligible integer not null default 0,
  d1_returned integer not null default 0,
  d7_eligible integer not null default 0,
  d7_returned integer not null default 0,
  d1_return numeric generated always as (case when d1_eligible > 0 then round(d1_returned::numeric / d1_eligible, 4) end) stored,
  d7_return numeric generated always as (case when d7_eligible > 0 then round(d7_returned::numeric / d7_eligible, 4) end) stored,
  open_reports integer not null default 0,
  refreshed_at timestamptz not null default now()
);

alter table public.metrics_daily enable row level security;
alter table public.metrics_daily force row level security;

revoke all on table public.metrics_daily from public, anon, authenticated;
grant select on table public.metrics_daily to authenticated;

create policy metrics_daily_select_staff on public.metrics_daily for select to authenticated
  using (public.is_staff());
