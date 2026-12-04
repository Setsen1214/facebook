-- M1: sources_public and stats_public (spec data 3, spec R10, AC-M1-26, AC-M1-28).
-- Both views are owned by postgres (not security invoker), so anon reads aggregates past the
-- staff-only RLS of the base tables. Demo rows never count (is_demo on profiles, sources,
-- waitlist_entries; verifications and source_visits count through their profile / source).
-- Per source, entries = visits + waitlist rows + registrations (profile_private.ref_source).
-- A source with fewer than 3 combined entries is folded into one row with label null
-- ("other", translated by the service), so a small count never names a source (R10).

create view public.sources_public
with (security_invoker = false)
as
  select s.slug, s.label
  from public.sources s
  where s.active and not s.is_demo;

revoke all on public.sources_public from public, anon, authenticated;
grant select on public.sources_public to anon, authenticated;

create view public.stats_public
with (security_invoker = false)
as
  with real_profiles as (
    select p.id from public.profiles p
    where not p.is_demo and p.status <> 'deleted'
  ),
  per_source as (
    select s.id, s.label,
      coalesce((select sum(v.count) from public.source_visits v where v.source_id = s.id), 0)
      + (select count(*) from public.waitlist_entries w
         where w.ref_source = s.slug and not w.is_demo)
      + (select count(*) from public.profile_private pp
         join real_profiles rp on rp.id = pp.user_id
         where pp.ref_source = s.slug) as entries
    from public.sources s
    where not s.is_demo
  ),
  grouped as (
    select case when ps.entries >= 3 then ps.id end as id,
      max(case when ps.entries >= 3 then ps.label end) as label,
      sum(ps.entries)::bigint as count
    from per_source ps
    where ps.entries > 0
    group by 1
  )
  select
    (select count(*) from real_profiles) as users,
    (select count(*) from public.verifications v
     join real_profiles rp on rp.id = v.user_id
     where v.verified and not v.locked) as verified,
    (select count(*) from public.waitlist_entries w where not w.is_demo) as waitlist,
    coalesce(
      (select jsonb_agg(jsonb_build_object('label', g.label, 'count', g.count)
         order by g.label is null, g.count desc, g.label)
       from grouped g),
      '[]'::jsonb) as per_source,
    now() as updated_at;

revoke all on public.stats_public from public, anon, authenticated;
grant select on public.stats_public to anon, authenticated;
