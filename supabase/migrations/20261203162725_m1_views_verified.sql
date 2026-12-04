-- M1: verified_public (spec data 3, AC-M1-40). Badge reads: only the ids of verified,
-- not locked users; no reason, counters or dates. Owned by postgres (not security
-- invoker) so it can read verifications past its owner/staff policy.
create view public.verified_public
with (security_invoker = false)
as
  select v.user_id
  from public.verifications v
  where v.verified and not v.locked;

revoke all on public.verified_public from public, anon, authenticated;
grant select on public.verified_public to authenticated;
