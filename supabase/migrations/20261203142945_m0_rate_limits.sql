-- M0: fixed-window rate limit counters (spec data 2, 10.1).
-- System table: no policies, no grants to anon/authenticated.
-- Only security-definer functions (and the service role) touch it.
create table public.rate_limits (
  key text not null check (length(key) between 3 and 300),
  window_start timestamptz not null,
  expires_at timestamptz not null,
  count integer not null default 0 check (count >= 0),
  created_at timestamptz not null default now(),
  primary key (key, window_start)
);

comment on table public.rate_limits is
  'Fixed-window counters. key = scope:subject. Written only by check_rate_limit().';

create index rate_limits_expires_at_idx on public.rate_limits (expires_at);

alter table public.rate_limits enable row level security;
alter table public.rate_limits force row level security;

revoke all on table public.rate_limits from public, anon, authenticated;

-- Hourly cleanup of expired windows.
create or replace function public.purge_rate_limits()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from public.rate_limits where expires_at < now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke execute on function public.purge_rate_limits() from public, anon, authenticated;
grant execute on function public.purge_rate_limits() to service_role;

select cron.schedule('purge-rate-limits', '0 * * * *', 'select public.purge_rate_limits()');
