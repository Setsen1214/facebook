-- M5: teen_groups (spec data 7, AC-M5-12). New groups start pending (pre-moderation) and
-- become active only through decide_teen_content (staff). Select: active groups to approved
-- teens, a pending group to its creator, staff. The creator joins as owner (trigger).
create table public.teen_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 60),
  kind text not null check (kind in ('hobby', 'homework')),
  description text check (char_length(description) <= 500),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index teen_groups_status_idx on public.teen_groups (status, created_at);

alter table public.teen_groups enable row level security;
alter table public.teen_groups force row level security;

revoke all on table public.teen_groups from public, anon, authenticated;
grant select on table public.teen_groups to authenticated;
grant insert (name, kind, description, created_by) on table public.teen_groups to authenticated;

create policy teen_groups_select on public.teen_groups for select to authenticated
  using (
    public.is_staff()
    or (public.teen_enabled() and public.my_space() = 'teen' and public.is_teen_approved(auth.uid())
        and (status = 'active' or created_by = auth.uid()))
  );

create policy teen_groups_insert_approved on public.teen_groups for insert to authenticated
  with check (
    public.teen_enabled() and created_by = auth.uid() and public.my_space() = 'teen'
    and public.is_teen_approved(auth.uid())
  );

create or replace function public.teen_group_active(p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.teen_groups g where g.id = p_group and g.status = 'active');
$$;

revoke execute on function public.teen_group_active(uuid) from public, anon;
grant execute on function public.teen_group_active(uuid) to authenticated, service_role;

create or replace function public.teen_groups_prepare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    new.status := 'pending';
    new.moderation_reason := null;
  end if;
  return new;
end;
$$;

create trigger teen_groups_prepare before insert on public.teen_groups
  for each row execute function public.teen_groups_prepare();
