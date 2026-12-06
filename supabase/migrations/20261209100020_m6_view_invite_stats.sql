-- M6: invite_stats (spec data 8, AC-M6-02). The caller's own links with the joined count:
-- profiles whose profile_private.ref_source equals the code, not demo and not deleted.
-- Owned by postgres (not security invoker) so the count can read other profiles; the
-- where clause limits rows to auth.uid(), and only aggregates leave the view.
create view public.invite_stats
with (security_invoker = false)
as
  select i.id, i.code, i.created_at,
    (select count(*) from public.profile_private pp
     join public.profiles p on p.id = pp.user_id
     where pp.ref_source = i.code and not p.is_demo and p.status <> 'deleted')::integer as joined
  from public.invite_links i
  where i.owner_id = auth.uid();

revoke all on public.invite_stats from public, anon, authenticated;
grant select on public.invite_stats to authenticated;
