-- M1: anonymize_user v5 (spec data 10.5, orchestrator decision 4, ban evasion). When a
-- sanction is kept, the id_hashes row is kept too, re-keyed to the same tombstone uuid, so
-- a later verification with the same register number is flagged as a duplicate; otherwise
-- it is deleted. The verified state is removed and an open request is expired (the purge
-- cron deletes its images). Everything else is unchanged from v4.
create or replace function public.anonymize_user(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tomb uuid := gen_random_uuid();
  v_keep boolean;
begin
  if not exists (
    select 1 from public.account_deletion_requests r
    where r.user_id = p_uid and r.cancelled_at is null and r.anonymized_at is null
  ) then
    raise exception 'anonymize_user: no open deletion request' using errcode = 'P0002';
  end if;

  v_keep := exists (
    select 1 from public.user_sanctions s where s.user_id = p_uid and s.lifted_at is null
  );
  if v_keep then
    update public.user_sanctions
      set user_id = v_tomb, reason = null, anonymized_at = now()
      where user_id = p_uid;
    update public.id_hashes set user_id = v_tomb where user_id = p_uid;
  else
    delete from public.user_sanctions where user_id = p_uid;
    delete from public.id_hashes where user_id = p_uid;
  end if;

  delete from public.verifications where user_id = p_uid;
  update public.verification_requests
    set status = 'expired', decided_at = now(), front_path = null, selfie_path = null
    where user_id = p_uid and status = 'pending';

  delete from public.waitlist_entries w
    using auth.users u
    where u.id = p_uid and w.email = u.email::extensions.citext;
  delete from public.profile_private where user_id = p_uid;
  delete from public.user_roles where user_id = p_uid;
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
  perform public.write_audit(
    'account_anonymized', 'user', p_uid::text,
    jsonb_build_object('sanctions_kept', v_keep), null
  );
end;
$$;
