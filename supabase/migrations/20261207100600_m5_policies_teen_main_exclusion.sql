-- M5: Main data stays out of the teen space (AC-M5-02, AC-M5-21, orchestrator rule "space
-- isolation"). Tables whose select policies did not check the space (news, hashtags) get a
-- restrictive policy: a teen-space account reads zero rows. verified_public (badge ids) is
-- redefined with the same condition. Anon reads of public news are unchanged.
create policy outlets_not_teen on public.outlets as restrictive for select to authenticated
  using (public.my_space() is distinct from 'teen');
create policy outlet_members_not_teen on public.outlet_members as restrictive for select to authenticated
  using (public.my_space() is distinct from 'teen');
create policy articles_not_teen on public.articles as restrictive for select to authenticated
  using (public.my_space() is distinct from 'teen');
create policy article_sources_not_teen on public.article_sources as restrictive for select to authenticated
  using (public.my_space() is distinct from 'teen');
create policy article_corrections_not_teen on public.article_corrections as restrictive for select to authenticated
  using (public.my_space() is distinct from 'teen');
create policy hashtags_not_teen on public.hashtags as restrictive for select to authenticated
  using (public.my_space() is distinct from 'teen');

create or replace view public.verified_public
with (security_invoker = false)
as
  select v.user_id
  from public.verifications v
  where v.verified and not v.locked and public.my_space() is distinct from 'teen';

revoke all on public.verified_public from public, anon, authenticated;
grant select on public.verified_public to authenticated;
