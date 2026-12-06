-- Launch fix H2: per-account login lockout inside GoTrue (Password Verification Attempt
-- hook), so a direct `/auth/v1/token?grant_type=password` call is counted the same as the
-- app's Server Action. 5 failed attempts per account in a fixed 15-minute window block the
-- account, even with the correct password, until the window ends. Success clears the count.
-- The app's own email-hash and IP-hash counters (auth-login.service.ts) stay as they are.
-- Cloud: this hook type needs a Supabase plan that offers it (see docs/deploy.md).
create or replace function public.hook_password_verification_attempt(event jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_window constant integer := 900;
  v_max constant integer := 5;
  v_key text := 'login_fail_user:' || coalesce(event ->> 'user_id', '');
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / v_window) * v_window);
  v_count integer;
begin
  if coalesce(event ->> 'user_id', '') = '' then
    return jsonb_build_object('decision', 'continue');
  end if;

  select r.count into v_count from public.rate_limits r
   where r.key = v_key and r.window_start = v_start;
  if coalesce(v_count, 0) >= v_max then
    return jsonb_build_object(
      'decision', 'reject',
      'message', 'too_many_login_attempts',
      'should_logout_user', false
    );
  end if;

  if coalesce((event ->> 'valid')::boolean, false) then
    delete from public.rate_limits r where r.key = v_key;
  else
    insert into public.rate_limits as r (key, window_start, expires_at, count)
    values (v_key, v_start, v_start + make_interval(secs => v_window), 1)
    on conflict (key, window_start) do update set count = r.count + 1;
  end if;
  return jsonb_build_object('decision', 'continue');
end;
$$;

revoke execute on function public.hook_password_verification_attempt(jsonb) from public, anon, authenticated;
grant execute on function public.hook_password_verification_attempt(jsonb) to supabase_auth_admin;
