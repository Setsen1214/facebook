-- M1: request/cancel account deletion v2 (orchestrator decision 3, AC-M1-20a).
-- Adds the sanction check: a suspended or banned account can neither start nor cancel a
-- deletion, even from a session that was open before the sanction (the proxy also ends
-- such sessions). Same signatures and error codes as v1 (m1_account_deletion).
create or replace function public.request_account_deletion()
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_at timestamptz;
begin
  if v_uid is null then
    raise exception 'request_account_deletion: not authenticated' using errcode = '42501';
  end if;
  if public.has_active_sanction(v_uid) then
    raise exception 'request_account_deletion: account sanctioned' using errcode = '42501';
  end if;
  update public.profiles set status = 'deactivated' where id = v_uid and status = 'active';
  if not found then
    raise exception 'request_account_deletion: account not active' using errcode = '42501';
  end if;
  insert into public.account_deletion_requests (user_id) values (v_uid)
  on conflict (user_id) do update
    set requested_at = now(), cancelled_at = null, anonymized_at = null
  returning requested_at into v_at;
  return v_at + interval '30 days';
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'cancel_account_deletion: not authenticated' using errcode = '42501';
  end if;
  if public.has_active_sanction(v_uid) then
    raise exception 'cancel_account_deletion: account sanctioned' using errcode = '42501';
  end if;
  update public.account_deletion_requests
    set cancelled_at = now()
    where user_id = v_uid
      and cancelled_at is null
      and anonymized_at is null
      and requested_at > now() - interval '30 days';
  if not found then
    raise exception 'cancel_account_deletion: no open request' using errcode = 'P0002';
  end if;
  update public.profiles set status = 'active' where id = v_uid and status = 'deactivated';
end;
$$;
