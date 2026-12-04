-- M1: unlock_verification (AC-M1-36). Admin only (aal2 via has_role). Clears the lock and
-- the rejection counter so the user may submit again; the reason goes to the audit log.
create or replace function public.unlock_verification(p_user uuid, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'unlock_verification: admin only' using errcode = '42501';
  end if;
  if coalesce(char_length(btrim(p_reason)), 0) not between 3 and 300 then
    raise exception 'unlock_verification: reason required' using errcode = '22023';
  end if;
  update public.verifications
    set locked = false, rejection_count = 0, updated_at = now()
    where user_id = p_user and locked;
  if not found then
    raise exception 'unlock_verification: not locked' using errcode = 'P0002';
  end if;
  perform public.write_audit('verification_unlock', 'user', p_user::text,
    jsonb_build_object('reason', btrim(p_reason)), null);
end;
$$;

revoke execute on function public.unlock_verification(uuid, text) from public, anon;
grant execute on function public.unlock_verification(uuid, text) to authenticated;
