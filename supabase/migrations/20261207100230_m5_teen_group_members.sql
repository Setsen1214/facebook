-- M5: teen_group_members (spec data 7, AC-M5-09). Select: members of the same group, the
-- member's linked parents (orchestrator rule: groups list), staff. An approved teen joins
-- an active group when the settings allow it; anyone leaves. The creator is the owner.
create table public.teen_group_members (
  group_id uuid not null references public.teen_groups (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index teen_group_members_user_idx on public.teen_group_members (user_id);

alter table public.teen_group_members enable row level security;
alter table public.teen_group_members force row level security;

revoke all on table public.teen_group_members from public, anon, authenticated;
grant select, delete on table public.teen_group_members to authenticated;
grant insert (group_id, user_id) on table public.teen_group_members to authenticated;

create or replace function public.is_teen_group_member(p_uid uuid, p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.teen_group_members m where m.group_id = p_group and m.user_id = p_uid);
$$;

revoke execute on function public.is_teen_group_member(uuid, uuid) from public, anon;
grant execute on function public.is_teen_group_member(uuid, uuid) to authenticated, service_role;

create policy teen_group_members_select on public.teen_group_members for select to authenticated
  using (
    public.is_staff()
    or public.is_parent_of(auth.uid(), user_id)
    or (public.teen_enabled() and public.my_space() = 'teen' and public.is_teen_group_member(auth.uid(), group_id))
  );

create policy teen_group_members_insert_self on public.teen_group_members for insert to authenticated
  with check (
    public.teen_enabled() and user_id = auth.uid() and public.my_space() = 'teen'
    and public.is_teen_approved(auth.uid()) and public.teen_group_active(group_id)
    and coalesce((select s.group_join_allowed from public.teen_settings s where s.teen_id = auth.uid()), false)
  );

create policy teen_group_members_delete_self on public.teen_group_members for delete to authenticated
  using (public.teen_enabled() and user_id = auth.uid());

create or replace function public.teen_groups_add_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.teen_group_members (group_id, user_id, role) values (new.id, new.created_by, 'owner');
  end if;
  return new;
end;
$$;

revoke execute on function public.teen_groups_add_owner() from public, anon, authenticated;

create trigger teen_groups_add_owner after insert on public.teen_groups
  for each row execute function public.teen_groups_add_owner();
