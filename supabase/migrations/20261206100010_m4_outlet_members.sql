-- M4: outlet_members (spec data 6, AC-M4-02). The owner row is written by decide_outlet()
-- on approval; the owner of an approved outlet may add verified authors. Every signed-in
-- user reads memberships (bylines). is_outlet_writer() is the publish check used by the
-- article functions: a member of an approved outlet, active and verified.
create table public.outlet_members (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'author')),
  created_at timestamptz not null default now(),
  unique (outlet_id, user_id)
);

create index outlet_members_user_idx on public.outlet_members (user_id);

alter table public.outlet_members enable row level security;
alter table public.outlet_members force row level security;

revoke all on table public.outlet_members from public, anon, authenticated;
grant select on table public.outlet_members to authenticated;
grant insert (outlet_id, user_id, role) on table public.outlet_members to authenticated;

create or replace function public.is_outlet_writer(p_outlet uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_uid is not null
    and public.is_active(p_uid)
    and public.is_verified(p_uid)
    and exists (
      select 1 from public.outlet_members m
      join public.outlets o on o.id = m.outlet_id
      where m.outlet_id = p_outlet and m.user_id = p_uid and o.status = 'approved'
    );
$$;

create or replace function public.is_outlet_owner(p_outlet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.outlet_members m
    where m.outlet_id = p_outlet and m.user_id = auth.uid() and m.role = 'owner'
  ) and public.is_outlet_writer(p_outlet);
$$;

revoke execute on function public.is_outlet_writer(uuid, uuid) from public, anon;
grant execute on function public.is_outlet_writer(uuid, uuid) to authenticated;
revoke execute on function public.is_outlet_owner(uuid) from public, anon;
grant execute on function public.is_outlet_owner(uuid) to authenticated;

create policy outlet_members_select_all on public.outlet_members for select to authenticated
  using (true);

create policy outlet_members_owner_adds_author on public.outlet_members for insert to authenticated
  with check (
    role = 'author'
    and public.is_outlet_owner(outlet_id)
    and public.is_verified(user_id)
  );
