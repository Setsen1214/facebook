-- M2: admin_metrics() (spec features M2 dashboard, AC-M2-31). Staff only (aal2 through
-- is_staff). Aggregates only, no ids. is_demo rows never count (profiles, sources,
-- user_activity_days, posts, reports). Days are Asia/Ulaanbaatar days.
-- D1/D7: of the users whose signup day + N is today or earlier, the share with a
-- user_activity_days row on signup day + N. Posts per active user per week: posts of the
-- last 7 days / distinct active users of the last 7 days.
create or replace function public.admin_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Ulaanbaatar')::date;
  v_out jsonb;
begin
  if not public.is_staff() then
    raise exception 'admin_metrics: staff only' using errcode = '42501';
  end if;
  with users as (
    select p.id, (p.created_at at time zone 'Asia/Ulaanbaatar')::date as day
    from public.profiles p where not p.is_demo and p.status <> 'deleted'
  ),
  ret as (
    select n, count(*) filter (where u.day + n <= v_today) as eligible,
      count(*) filter (where u.day + n <= v_today and exists (
        select 1 from public.user_activity_days a
        where a.user_id = u.id and a.day = u.day + n and not a.is_demo)) as returned
    from users u cross join (values (1), (7)) d(n) group by n
  ),
  active as (
    select count(distinct a.user_id) as n from public.user_activity_days a
    where not a.is_demo and a.day > v_today - 7
  ),
  week_posts as (
    select count(*) as n from public.posts p
    where not p.is_demo and p.created_at > now() - interval '7 days'
  ),
  open_reports as (
    select r.priority, r.created_at from public.reports r where r.status = 'open' and not r.is_demo
  )
  select jsonb_build_object(
    'users', (select count(*) from users),
    'verified', (select count(*) from public.verifications v join users u on u.id = v.user_id
                 where v.verified and not v.locked),
    'signups_today', (select count(*) from users where day = v_today),
    'signups_7d', (select count(*) from users where day > v_today - 7),
    'per_source', coalesce((select jsonb_agg(jsonb_build_object('slug', s.slug, 'label', s.label,
        'visits', coalesce((select sum(sv.count) from public.source_visits sv where sv.source_id = s.id), 0),
        'signups', (select count(*) from public.profile_private pp join users u on u.id = pp.user_id
                    where pp.ref_source = s.slug)) order by s.slug)
      from public.sources s where not s.is_demo), '[]'::jsonb),
    'no_source', (select count(*) from users u left join public.profile_private pp on pp.user_id = u.id
                  where pp.ref_source is null),
    'd1', (select jsonb_build_object('eligible', eligible, 'returned', returned) from ret where n = 1),
    'd7', (select jsonb_build_object('eligible', eligible, 'returned', returned) from ret where n = 7),
    'posts_week', (select n from week_posts),
    'active_week', (select n from active),
    'open_reports', (select count(*) from open_reports),
    'oldest_urgent', (select min(created_at) from open_reports where priority = 'urgent'),
    'oldest_normal', (select min(created_at) from open_reports where priority <> 'urgent'),
    'pending_verifications', (select count(*) from public.verification_requests vr
                              where vr.status = 'pending' and vr.submitted_at is not null),
    'oldest_verification', (select min(vr.submitted_at) from public.verification_requests vr
                            where vr.status = 'pending' and vr.submitted_at is not null)
  ) into v_out;
  return v_out;
end;
$$;

revoke execute on function public.admin_metrics() from public, anon;
grant execute on function public.admin_metrics() to authenticated;
