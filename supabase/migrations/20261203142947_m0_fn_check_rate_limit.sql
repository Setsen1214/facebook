-- M0: check_rate_limit(scope, subject, window_sec, max) (spec data 10.1, AC-M0-07).
-- Fixed window upsert. Returns {allowed, remaining, retry_after_sec}.
-- For authenticated callers the subject is forced to auth.uid(): a forged subject is ignored.
-- Anonymous actors go through the service client with a hashed subject.
create or replace function public.check_rate_limit(
  scope text,
  subject text,
  window_sec integer,
  max integer
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_subject text := subject;
  v_start timestamptz;
  v_end timestamptz;
  v_count integer;
begin
  if coalesce(scope, '') = '' or window_sec is null or window_sec <= 0
     or max is null or max < 0 then
    raise exception 'check_rate_limit: invalid arguments' using errcode = '22023';
  end if;

  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    v_subject := auth.uid()::text;
  end if;

  if coalesce(v_subject, '') = '' then
    raise exception 'check_rate_limit: subject required' using errcode = '22023';
  end if;

  v_start := to_timestamp(floor(extract(epoch from now()) / window_sec) * window_sec);
  v_end := v_start + make_interval(secs => window_sec);

  insert into public.rate_limits as r (key, window_start, expires_at, count)
  values (scope || ':' || v_subject, v_start, v_end, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  return jsonb_build_object(
    'allowed', v_count <= max,
    'remaining', greatest(max - v_count, 0),
    'retry_after_sec', case
      when v_count <= max then 0
      else greatest(ceil(extract(epoch from (v_end - clock_timestamp())))::integer, 1)
    end
  );
end;
$$;

revoke execute on function public.check_rate_limit(text, text, integer, integer)
  from public, anon;
grant execute on function public.check_rate_limit(text, text, integer, integer)
  to authenticated, service_role;
