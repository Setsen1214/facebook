-- Launch fix M5 (spec 6.3 "Demo data"): demo rows (is_demo) are visible only while the
-- `demo_content` flag is on. Off by default, so a production database never shows demo
-- users or their content even if demo rows exist. `npm run seed:demo` turns it on,
-- `npm run seed:demo:clear` turns it off. Staff, owners and members keep their own access.
-- Covered: profiles (own restrictive policy), every Main surface that goes through can_see_user() (profiles, posts, comments,
-- listings, reviews, businesses, DMs, search, feed), outlets, articles, context notes and
-- the anon scam_public view. Teen content stays behind the separate `teen_space` flag.
insert into public.feature_flags (name, enabled)
values ('demo_content', false)
on conflict (name) do nothing;

create or replace function public.demo_visible()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_feature_on('demo_content');
$$;

revoke execute on function public.demo_visible() from public;
grant execute on function public.demo_visible() to anon, authenticated, service_role;

create or replace function public.can_see_user(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.my_space() = 'main', false)
    and exists (
      select 1 from public.profiles p
      where p.id = uid and p.space = 'main' and p.status not in ('banned', 'deactivated', 'deleted')
        and (not p.is_demo or public.demo_visible())
    )
    and not public.is_banned(uid)
    and not public.is_blocked_between(auth.uid(), uid);
$$;

create policy profiles_select_demo on public.profiles as restrictive for select to authenticated
  using (id = auth.uid() or public.is_staff() or not is_demo or public.demo_visible());

create policy outlets_select_demo on public.outlets as restrictive for select to authenticated
  using (not is_demo or public.demo_visible() or applicant_id = auth.uid() or public.is_staff());

create policy articles_select_demo on public.articles as restrictive for select to authenticated
  using (
    not is_demo or public.demo_visible() or public.is_staff()
    or exists (select 1 from public.outlet_members m where m.outlet_id = articles.outlet_id and m.user_id = auth.uid())
  );

create policy context_notes_select_demo on public.context_notes as restrictive for select to authenticated
  using (not is_demo or public.demo_visible() or author_id = auth.uid() or public.is_staff());

create or replace view public.scam_public with (security_barrier) as
  select r.id,
         coalesce(p.handle::text, r.subject_username) as subject_handle,
         r.subject_kind,
         r.scam_type,
         r.decided_at,
         r.decision_reason as decision_summary,
         (select s.body from public.scam_responses s
           where s.report_id = r.id and s.status in ('open', 'accepted')
           order by s.created_at desc limit 1) as response,
         r.is_demo
    from public.scam_reports r
    left join public.profiles p on p.id = r.subject_profile_id
   where r.status = 'upheld'
     and (not r.is_demo or public.demo_visible());

revoke all on public.scam_public from public, anon, authenticated;
grant select on public.scam_public to anon, authenticated;
