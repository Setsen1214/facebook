-- M1: profiles (spec data 3, AC-M1-13). id = auth uid, no foreign key so
-- anonymization can delete the auth user and keep the tombstone (R14).
-- Rows are created only by the signup trigger. Owners update 4 columns only.
create table public.profiles (
  id uuid primary key,
  handle extensions.citext not null unique
    check (handle ~ '^[a-z0-9_.-]{3,30}$'),
  display_name text not null check (char_length(btrim(display_name)) between 2 and 40),
  avatar_path text check (char_length(avatar_path) <= 300),
  bio text check (char_length(bio) <= 300),
  city text check (char_length(city) <= 60),
  space text not null check (space in ('teen', 'main')),
  status text not null default 'active'
    check (status in ('active', 'suspended', 'banned', 'deactivated', 'deleted')),
  is_demo boolean not null default false,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index profiles_space_status_idx on public.profiles (space, status);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, avatar_path, bio, city) on table public.profiles to authenticated;

-- my_space(): the caller's space ('teen' or 'main'), null when no profile.
create or replace function public.my_space()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.space from public.profiles p where p.id = auth.uid();
$$;

revoke execute on function public.my_space() from public, anon;
grant execute on function public.my_space() to authenticated, service_role;

-- Select: owner; staff; Main users see Main profiles that are not banned or deactivated.
-- Blocks (M2) and linked parents (M5) extend this with new policies.
create policy profiles_select_visible
  on public.profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_staff()
    or (
      space = 'main'
      and status not in ('banned', 'deactivated')
      and public.my_space() = 'main'
    )
  );

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create or replace function public.profiles_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.profiles_touch_updated_at();
