-- M1: anonymize_user(uid) v1 (spec R14, data 3, AC-M1-20). Service role only (cron service).
-- Removes PII rows, turns the profile into a tombstone and keeps proof rows without PII:
--   * consents move to a fresh random tombstone id (kept 1 year as legal proof);
--   * admin_audit_log rows stay (ids only, no PII);
--   * reviews and scam reports (M3) keep pointing at the tombstone profile.
-- The caller deletes the auth user afterwards (auth admin API), which cascades the rest.
-- Later milestones extend this with their own tables (create or replace).
create or replace function public.anonymize_user(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tomb uuid := gen_random_uuid();
begin
  if not exists (
    select 1 from public.account_deletion_requests r
    where r.user_id = p_uid and r.cancelled_at is null and r.anonymized_at is null
  ) then
    raise exception 'anonymize_user: no open deletion request' using errcode = 'P0002';
  end if;

  delete from public.profile_private where user_id = p_uid;
  delete from public.user_roles where user_id = p_uid;
  delete from public.user_sanctions where user_id = p_uid;
  delete from public.user_activity_days where user_id = p_uid;
  delete from public.admin_sessions where user_id = p_uid;
  update public.consents set user_id = v_tomb where user_id = p_uid;

  update public.profiles
    set handle = 'deleted-' || substr(replace(v_tomb::text, '-', ''), 1, 12),
        display_name = 'Устгагдсан хэрэглэгч',
        avatar_path = null,
        bio = null,
        city = null,
        status = 'deleted',
        deleted_at = now()
    where id = p_uid;

  update public.account_deletion_requests set anonymized_at = now() where user_id = p_uid;
  perform public.write_audit('account_anonymized', 'user', p_uid::text, '{}'::jsonb, null);
end;
$$;

revoke execute on function public.anonymize_user(uuid) from public, anon, authenticated;
grant execute on function public.anonymize_user(uuid) to service_role;

-- Requests whose 30-day grace period has passed (oldest first). Service role only.
create or replace function public.due_account_deletions(p_limit int default 100)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.user_id from public.account_deletion_requests r
  where r.cancelled_at is null
    and r.anonymized_at is null
    and r.requested_at <= now() - interval '30 days'
  order by r.requested_at
  limit greatest(1, least(p_limit, 500));
$$;

revoke execute on function public.due_account_deletions(int) from public, anon, authenticated;
grant execute on function public.due_account_deletions(int) to service_role;
