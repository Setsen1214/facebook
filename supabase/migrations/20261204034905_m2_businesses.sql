-- M2: businesses (spec data 4, AC-M2-02). Visible businesses are shown to Main users who
-- can see the owner (no block, owner not banned); owner and staff see all. Insert by a
-- verified, active Main owner (max 3, trigger). Status changes only through
-- moderate_content(). is_demo is not granted to clients.
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  category_id uuid not null references public.categories (id),
  city text check (char_length(city) <= 60),
  bio text check (char_length(bio) <= 1000),
  avatar_path text check (char_length(avatar_path) <= 300),
  contact_kind text not null default 'message'
    check (contact_kind in ('message', 'email', 'phone_link')),
  contact_value text check (char_length(contact_value) <= 200),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (contact_kind = 'message' or contact_value is not null)
);

create index businesses_owner_idx on public.businesses (owner_id);
create index businesses_directory_idx
  on public.businesses (category_id, city, created_at desc, id desc) where status = 'visible';

alter table public.businesses enable row level security;
alter table public.businesses force row level security;

revoke all on table public.businesses from public, anon, authenticated;
grant select, delete on table public.businesses to authenticated;
grant insert (owner_id, name, category_id, city, bio, avatar_path, contact_kind, contact_value)
  on table public.businesses to authenticated;
grant update (name, category_id, city, bio, avatar_path, contact_kind, contact_value)
  on table public.businesses to authenticated;

create policy businesses_select_visible on public.businesses for select to authenticated
  using (
    owner_id = auth.uid()
    or public.is_staff()
    or (status = 'visible' and public.can_see_user(owner_id))
  );

create policy businesses_insert_verified on public.businesses for insert to authenticated
  with check (
    owner_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
  );

create policy businesses_update_own on public.businesses for update to authenticated
  using (owner_id = auth.uid() and status <> 'removed')
  with check (owner_id = auth.uid());

create policy businesses_delete_own on public.businesses for delete to authenticated
  using (owner_id = auth.uid());
