-- M1: user_roles (spec data 3, AC-M1-13) plus has_role() and is_staff() (spec data 1).
-- The helpers live here, not in m1_fn_helpers, because later policies (profiles,
-- profile_private) need them and policies can only reference existing functions.
-- Roles are written only by the service role. Never read roles from JWT metadata.
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.user_roles is
  'One role per user. Writes: service role only (admin services, seed).';

alter table public.user_roles enable row level security;
alter table public.user_roles force row level security;

revoke all on table public.user_roles from public, anon, authenticated;
grant select on table public.user_roles to authenticated;

-- has_role(r): caller holds role r. Admin implies moderator; every row implies user.
create or replace function public.has_role(r text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and (ur.role = r or r = 'user' or (r = 'moderator' and ur.role = 'admin'))
  );
$$;

-- is_staff(): moderator or admin.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('moderator');
$$;

revoke execute on function public.has_role(text) from public, anon;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.has_role(text) to authenticated, service_role;
grant execute on function public.is_staff() to authenticated, service_role;

create policy user_roles_select_own_or_staff
  on public.user_roles
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_staff());
