-- M6: metrics_snapshot(day) (AC-M6-17, AC-M6-22, AC-M2-31). The one place the dashboard
-- numbers are computed, as of the end of `day` (Asia/Ulaanbaatar). Used by refresh_metrics()
-- for metrics_daily and by admin_metrics() as the fallback for today. is_demo rows never
-- count (profiles, user_activity_days, posts, reports); deleted accounts do not count.
-- Keys match the metrics_daily columns. No client access.
create or replace function public.metrics_snapshot(p_day date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with users as (
    select p.id, (p.created_at at time zone 'Asia/Ulaanbaatar')::date as day
    from public.profiles p where not p.is_demo and p.status <> 'deleted'
      and (p.created_at at time zone 'Asia/Ulaanbaatar')::date <= p_day
  ),
  ret as (
    select n, count(*) filter (where u.day + n <= p_day) as eligible,
      count(*) filter (where u.day + n <= p_day and exists (
        select 1 from public.user_activity_days a
        where a.user_id = u.id and a.day = u.day + n and not a.is_demo)) as returned
    from users u cross join (values (1), (7)) d(n) group by n
  ),
  acts as (
    select a.user_id, a.day from public.user_activity_days a
    where not a.is_demo and a.day > p_day - 7 and a.day <= p_day
  ),
  posts as (
    select (p.created_at at time zone 'Asia/Ulaanbaatar')::date as day from public.posts p
    where not p.is_demo and (p.created_at at time zone 'Asia/Ulaanbaatar')::date between p_day - 6 and p_day
  )
  select jsonb_build_object(
    'day', p_day,
    'signups', (select count(*) from users where day = p_day),
    'verified', (select count(*) from public.verifications v join users u on u.id = v.user_id
                 where v.verified and not v.locked
                   and (v.verified_at at time zone 'Asia/Ulaanbaatar')::date <= p_day),
    'posts', (select count(*) from posts where day = p_day),
    'posts_week', (select count(*) from posts),
    'active_users', (select count(distinct user_id) from acts where day = p_day),
    'active_week', (select count(distinct user_id) from acts),
    'd1_eligible', coalesce((select eligible from ret where n = 1), 0),
    'd1_returned', coalesce((select returned from ret where n = 1), 0),
    'd7_eligible', coalesce((select eligible from ret where n = 7), 0),
    'd7_returned', coalesce((select returned from ret where n = 7), 0),
    'open_reports', (select count(*) from public.reports r where r.status = 'open' and not r.is_demo
                     and (r.created_at at time zone 'Asia/Ulaanbaatar')::date <= p_day)
  );
$$;

revoke execute on function public.metrics_snapshot(date) from public, anon, authenticated;
grant execute on function public.metrics_snapshot(date) to service_role;
