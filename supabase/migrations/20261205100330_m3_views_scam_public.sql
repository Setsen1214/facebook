-- M3: scam_public view and scam_check() (spec data 5, AC-M3-11, AC-M3-12, AC-M3-17).
-- Upheld reports only (demo rows carry is_demo for the "Demo" label, AC-M6-16). No reporter, no phone, no evidence, no description: the
-- subject handle, type, decision date and summary, and the latest open or accepted
-- response. The view runs with its owner's rights (it is the only anon-readable surface).
create view public.scam_public with (security_barrier) as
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
   where r.status = 'upheld';

revoke all on public.scam_public from public, anon, authenticated;
grant select on public.scam_public to anon, authenticated;

-- Matches upheld reports by handle or username (case-insensitive) or by phone HMAC.
-- The HMAC is computed in the service; the column never leaves the database.
create or replace function public.scam_check(p_handle text default null, p_phone_hmac bytea default null)
returns setof public.scam_public
language sql
stable
security definer
set search_path = ''
as $$
  select v.* from public.scam_public v
    join public.scam_reports r on r.id = v.id
    left join public.profiles p on p.id = r.subject_profile_id
   where (p_handle is not null and (lower(p.handle::text) = lower(p_handle)
                                    or lower(r.subject_username) = lower(p_handle)))
      or (p_phone_hmac is not null and r.subject_phone_hmac = p_phone_hmac)
   order by v.decided_at desc
   limit 20;
$$;

revoke execute on function public.scam_check(text, bytea) from public;
grant execute on function public.scam_check(text, bytea) to anon, authenticated, service_role;
