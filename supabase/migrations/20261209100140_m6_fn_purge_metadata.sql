-- M6: purge_metadata() (spec 6.2 retention, overview 6.2). Called daily by the Vercel cron
-- route /api/cron/purge-metadata (service role). Deletes: decided (rejected or expired)
-- verification requests older than 1 year, admin_audit_log rows older than 2 years (the
-- append-only trigger allows exactly these), and consent rows of anonymized accounts
-- (user id is a tombstone with no profile) granted more than 1 year ago. Returns counts.
create or replace function public.purge_metadata()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_req integer;
  v_audit integer;
  v_consents integer;
begin
  delete from public.verification_requests r
    where r.status in ('rejected', 'expired')
      and coalesce(r.decided_at, r.created_at) < now() - interval '1 year';
  get diagnostics v_req = row_count;
  delete from public.admin_audit_log a where a.created_at < now() - interval '2 years';
  get diagnostics v_audit = row_count;
  delete from public.consents c
    where c.granted_at < now() - interval '1 year'
      and not exists (select 1 from public.profiles p where p.id = c.user_id);
  get diagnostics v_consents = row_count;
  return jsonb_build_object('verification_requests', v_req, 'audit', v_audit, 'consents', v_consents);
end;
$$;

revoke execute on function public.purge_metadata() from public, anon, authenticated;
grant execute on function public.purge_metadata() to service_role;
