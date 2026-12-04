-- M1: anonymize_user v2 (orchestrator decision 2: ban evasion through account deletion).
-- Legal basis for the kept rows: legitimate interest in fraud prevention (PDPL review, OI).
-- If the user has any sanction that was not lifted (an active ban, or an upheld suspend or
-- ban), the sanction rows are kept, re-keyed to the tombstone uuid, and their free-text
-- reason is replaced, so they hold no PII. M1 Part D re-keys the id_hashes row to the same
-- tombstone uuid, so a later verification with the same register number finds the ban.
-- Without such a sanction, sanction rows are deleted as in v1.
-- user_sanctions.user_id loses its foreign key to profiles: tombstone ids have no profile.
alter table public.user_sanctions drop constraint if exists user_sanctions_user_id_fkey;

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
      set user_id = v_tomb, reason = 'anonymized'
      where user_id = p_uid;
  else
    delete from public.user_sanctions where user_id = p_uid;
  end if;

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
