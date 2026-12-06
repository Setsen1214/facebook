-- M5: touch_login v2 (spec data 10.5, AC-M5-17). Same as M1, plus promote_teens() for the
-- caller, so a teen who turned 16 moves to Main at the next login.
create or replace function public.touch_login()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'touch_login: not authenticated' using errcode = '42501';
  end if;
  perform public.promote_teens(auth.uid());
  update public.profile_private set last_login_at = now() where user_id = auth.uid();
  perform public.touch_activity();
end;
$$;
