-- M1: account_deletion_requests + request/cancel functions (spec data 3, R14, AC-M1-20).
-- Delete = deactivate now, anonymize after a 30-day grace period (cron). The owner reads
-- their own row; writes go only through the two functions below, which also set
-- profiles.status (not client-writable).
create table public.account_deletion_requests (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  requested_at timestamptz not null default now(),
  cancelled_at timestamptz,
  anonymized_at timestamptz,
  check (cancelled_at is null or anonymized_at is null)
);

create index account_deletion_due_idx on public.account_deletion_requests (requested_at)
  where cancelled_at is null and anonymized_at is null;

alter table public.account_deletion_requests enable row level security;
alter table public.account_deletion_requests force row level security;

revoke all on table public.account_deletion_requests from public, anon, authenticated;
grant select on table public.account_deletion_requests to authenticated;

create policy account_deletion_requests_select_own
  on public.account_deletion_requests
  for select
  to authenticated
  using (user_id = auth.uid());

-- Deactivates the caller and returns the anonymization date (requested_at + 30 days).
-- Only an active account can ask; suspended and banned accounts have no session anyway.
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

-- Cancels an open request within 30 days and restores status 'active'.
-- No open request: raises no_data_found (P0002), mapped to NOT_FOUND by the service.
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

revoke execute on function public.request_account_deletion() from public, anon;
revoke execute on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;
