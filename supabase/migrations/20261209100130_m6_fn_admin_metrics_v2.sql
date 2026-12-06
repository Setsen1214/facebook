-- M6: admin_metrics() v2 (AC-M2-31, AC-M6-03, AC-M6-17, AC-M6-22). D1, D7, posts and active
-- users of the week come from today's metrics_daily row (hourly refresh), else from
-- metrics_snapshot(today): one logic for both. Invite sources are grouped into one entry
-- (slug 'invites', label null, group 'invites'), never per user. Demo rows never count.
create or replace function public.admin_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Ulaanbaatar')::date;
  v_m jsonb;
  v_out jsonb;
begin
  if not public.is_staff() then
    raise exception 'admin_metrics: staff only' using errcode = '42501';
  end if;
  v_m := coalesce((select to_jsonb(m) from public.metrics_daily m where m.day = v_today),
                  public.metrics_snapshot(v_today));
  with users as (
    select p.id, (p.created_at at time zone 'Asia/Ulaanbaatar')::date as day
    from public.profiles p where not p.is_demo and p.status <> 'deleted'
  ),
  src as (
    select case when s.kind = 'invite' then 'invites' else s.slug end as slug,
      case when s.kind = 'invite' then null else s.label end as label,
      s.kind = 'invite' as inv,
      coalesce((select sum(sv.count) from public.source_visits sv where sv.source_id = s.id), 0) as visits,
      (select count(*) from public.profile_private pp join users u on u.id = pp.user_id
       where pp.ref_source = s.slug) as signups
    from public.sources s where not s.is_demo
  ),
  per_source as (
    select slug, max(label) as label, bool_or(inv) as inv, sum(visits) as visits, sum(signups) as signups
    from src group by slug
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
    'per_source', coalesce((select jsonb_agg(jsonb_build_object('slug', ps.slug, 'label', ps.label,
        'group', case when ps.inv then 'invites' end, 'visits', ps.visits, 'signups', ps.signups)
        order by ps.inv, ps.slug) from per_source ps), '[]'::jsonb),
    'no_source', (select count(*) from users u left join public.profile_private pp on pp.user_id = u.id
                  where pp.ref_source is null),
    'd1', jsonb_build_object('eligible', v_m->'d1_eligible', 'returned', v_m->'d1_returned'),
    'd7', jsonb_build_object('eligible', v_m->'d7_eligible', 'returned', v_m->'d7_returned'),
    'posts_week', v_m->'posts_week',
    'active_week', v_m->'active_week',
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
