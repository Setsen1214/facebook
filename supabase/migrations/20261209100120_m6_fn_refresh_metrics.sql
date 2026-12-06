-- M6: refresh_metrics(from, to) (spec 6.2, AC-M6-17). Upserts metrics_daily for each day
-- in the range from metrics_snapshot(). Default: yesterday and today (hourly pg_cron).
-- Returns the number of rows written. Service role and pg_cron only.
create or replace function public.refresh_metrics(p_from date default null, p_to date default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_to date := coalesce(p_to, (now() at time zone 'Asia/Ulaanbaatar')::date);
  v_day date := coalesce(p_from, v_to - 1);
  v_s jsonb;
  v_n integer := 0;
begin
  while v_day <= v_to loop
    v_s := public.metrics_snapshot(v_day);
    insert into public.metrics_daily as m (day, signups, verified, posts, posts_week, active_users,
      active_week, d1_eligible, d1_returned, d7_eligible, d7_returned, open_reports, refreshed_at)
    values (v_day, (v_s->>'signups')::int, (v_s->>'verified')::int, (v_s->>'posts')::int,
      (v_s->>'posts_week')::int, (v_s->>'active_users')::int, (v_s->>'active_week')::int,
      (v_s->>'d1_eligible')::int, (v_s->>'d1_returned')::int, (v_s->>'d7_eligible')::int,
      (v_s->>'d7_returned')::int, (v_s->>'open_reports')::int, now())
    on conflict (day) do update set signups = excluded.signups, verified = excluded.verified,
      posts = excluded.posts, posts_week = excluded.posts_week, active_users = excluded.active_users,
      active_week = excluded.active_week, d1_eligible = excluded.d1_eligible,
      d1_returned = excluded.d1_returned, d7_eligible = excluded.d7_eligible,
      d7_returned = excluded.d7_returned, open_reports = excluded.open_reports, refreshed_at = now();
    v_n := v_n + 1;
    v_day := v_day + 1;
  end loop;
  return v_n;
end;
$$;

revoke execute on function public.refresh_metrics(date, date) from public, anon, authenticated;
grant execute on function public.refresh_metrics(date, date) to service_role;
