-- M5: teen_profiles (spec data 7, AC-M5-08). The only teen data other teens may see:
-- display name, avatar and hobbies, plus the handle code used to find a friend. No bio,
-- city, school, phone, birthdate or real name columns exist here. Rows are created by the
-- signup trigger; approved_at is set when a parent link is approved (functions only).
-- Visibility to friends and group members is added with those tables (m5_teen_group_members).
create table public.teen_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  avatar_path text check (char_length(avatar_path) <= 300),
  hobbies text[] not null default '{}' check (cardinality(hobbies) <= 10),
  handle_code text not null unique check (handle_code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  approved_at timestamptz,
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.teen_profiles enable row level security;
alter table public.teen_profiles force row level security;

revoke all on table public.teen_profiles from public, anon, authenticated;
grant select (user_id, display_name, avatar_path, hobbies, handle_code, approved_at, created_at)
  on table public.teen_profiles to authenticated;
grant update (display_name, avatar_path, hobbies) on table public.teen_profiles to authenticated;

-- is_teen_approved(uid): an active teen-space account whose parent link was approved.
create or replace function public.is_teen_approved(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.teen_profiles t
    join public.profiles p on p.id = t.user_id
    where t.user_id = p_uid and t.approved_at is not null
      and p.space = 'teen' and p.status = 'active'
  );
$$;

revoke execute on function public.is_teen_approved(uuid) from public, anon;
grant execute on function public.is_teen_approved(uuid) to authenticated, service_role;

-- 8 characters without look-alikes (no I, O, 0, 1). Retries on the rare collision.
create or replace function public.new_teen_handle_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_bytes bytea;
begin
  loop
    v_bytes := extensions.gen_random_bytes(8);
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_abc, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.teen_profiles t where t.handle_code = v_code);
  end loop;
  return v_code;
end;
$$;

revoke execute on function public.new_teen_handle_code() from public, anon, authenticated;

create policy teen_profiles_select_own_or_staff on public.teen_profiles for select to authenticated
  using (public.is_staff() or (public.teen_enabled() and user_id = auth.uid()));

create policy teen_profiles_update_own on public.teen_profiles for update to authenticated
  using (public.teen_enabled() and user_id = auth.uid() and public.my_space() = 'teen')
  with check (
    user_id = auth.uid()
    and (avatar_path is null or avatar_path like auth.uid()::text || '/%')
    and coalesce(array_length(hobbies, 1), 0) <= 10
  );

create or replace function public.teen_profiles_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.hobbies := array(select left(btrim(h), 40) from unnest(new.hobbies) h where btrim(h) <> '');
  return new;
end;
$$;

create trigger teen_profiles_touch before update on public.teen_profiles
  for each row execute function public.teen_profiles_touch();
