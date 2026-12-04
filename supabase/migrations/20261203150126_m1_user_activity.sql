-- M1: user_activity_days + touch_activity() + touch_login() (spec data 3 and 10.5).
-- No client table access. One row per user per Asia/Ulaanbaatar day (D1/D7 metrics).
-- touch_login() has no teen logic yet; promote_teens() is added in M5.
create table public.user_activity_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create index user_activity_days_day_idx on public.user_activity_days (day);

alter table public.user_activity_days enable row level security;
alter table public.user_activity_days force row level security;

revoke all on table public.user_activity_days from public, anon, authenticated;

create or replace function public.touch_activity()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'touch_activity: not authenticated' using errcode = '42501';
  end if;
  insert into public.user_activity_days (user_id, day, is_demo)
  select p.id, (now() at time zone 'Asia/Ulaanbaatar')::date, p.is_demo
  from public.profiles p
  where p.id = auth.uid()
  on conflict (user_id, day) do nothing;
end;
$$;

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
  update public.profile_private set last_login_at = now() where user_id = auth.uid();
  perform public.touch_activity();
end;
$$;

revoke execute on function public.touch_activity() from public, anon;
revoke execute on function public.touch_login() from public, anon;
grant execute on function public.touch_activity() to authenticated;
grant execute on function public.touch_login() to authenticated;
