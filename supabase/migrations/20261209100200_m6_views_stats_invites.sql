-- M6: stats_public v2 and sources_public v2 (AC-M6-03, R10, AC-M1-26). All invite sources
-- count as one "invites" row (label null, group 'invites'), never per user; the min-3 rule
-- then applies to that row like any source (else it folds into "other"). sources_public no
-- longer lists invite slugs. Columns unchanged otherwise; demo rows never count.
create or replace view public.sources_public
with (security_invoker = false)
as
  select s.slug, s.label
  from public.sources s
  where s.active and not s.is_demo and s.kind <> 'invite';

create or replace view public.stats_public
with (security_invoker = false)
as
  with real_profiles as (
    select p.id from public.profiles p
    where not p.is_demo and p.status <> 'deleted'
  ),
  per_source as (
    select case when s.kind = 'invite' then null else s.id end as id,
      s.kind = 'invite' as inv,
      case when s.kind = 'invite' then null else s.label end as label,
      coalesce((select sum(v.count) from public.source_visits v where v.source_id = s.id), 0)
      + (select count(*) from public.waitlist_entries w
         where w.ref_source = s.slug and not w.is_demo)
      + (select count(*) from public.profile_private pp
         join real_profiles rp on rp.id = pp.user_id
         where pp.ref_source = s.slug) as entries
    from public.sources s
    where not s.is_demo
  ),
  merged as (
    select id, inv, max(label) as label, sum(entries) as entries
    from per_source group by id, inv
  ),
  grouped as (
    select case when m.entries >= 3 then m.id end as id,
      m.entries >= 3 and m.inv as inv,
      max(case when m.entries >= 3 then m.label end) as label,
      sum(m.entries)::bigint as count
    from merged m
    where m.entries > 0
    group by 1, 2
  )
  select
    (select count(*) from real_profiles) as users,
    (select count(*) from public.verifications v
     join real_profiles rp on rp.id = v.user_id
     where v.verified and not v.locked) as verified,
    (select count(*) from public.waitlist_entries w where not w.is_demo) as waitlist,
    coalesce(
      (select jsonb_agg(jsonb_build_object('label', g.label, 'count', g.count)
           || case when g.inv then '{"group": "invites"}'::jsonb else '{}'::jsonb end
         order by g.label is null and not g.inv, g.count desc, g.label)
       from grouped g),
      '[]'::jsonb) as per_source,
    now() as updated_at;
