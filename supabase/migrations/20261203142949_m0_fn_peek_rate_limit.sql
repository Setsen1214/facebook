-- M0: peek_rate_limit(scope, subject, window_sec, max): read-only check (spec data 10.1).
-- Used before sign-in: blocked when the window already holds `max` failures,
-- even if the next password is correct. Same subject rule as check_rate_limit.
create or replace function public.peek_rate_limit(
  scope text,
  subject text,
  window_sec integer,
  max integer
)
returns jsonb
language plpgsql
stable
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
    raise exception 'peek_rate_limit: invalid arguments' using errcode = '22023';
  end if;

  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    v_subject := auth.uid()::text;
  end if;

  if coalesce(v_subject, '') = '' then
    raise exception 'peek_rate_limit: subject required' using errcode = '22023';
  end if;

  v_start := to_timestamp(floor(extract(epoch from now()) / window_sec) * window_sec);
  v_end := v_start + make_interval(secs => window_sec);

  select r.count into v_count
  from public.rate_limits r
  where r.key = scope || ':' || v_subject and r.window_start = v_start;

  v_count := coalesce(v_count, 0);

  return jsonb_build_object(
    'allowed', v_count < max,
    'remaining', greatest(max - v_count, 0),
    'retry_after_sec', case
      when v_count < max then 0
      else greatest(ceil(extract(epoch from (v_end - clock_timestamp())))::integer, 1)
    end
  );
end;
$$;

revoke execute on function public.peek_rate_limit(text, text, integer, integer)
  from public, anon;
grant execute on function public.peek_rate_limit(text, text, integer, integer)
  to authenticated, service_role;
