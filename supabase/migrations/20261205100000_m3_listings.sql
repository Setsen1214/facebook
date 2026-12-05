-- M3: listings (spec data 5, AC-M3-01..03). Active listings are shown to Main users who
-- can see the seller (no block, seller not banned); the seller and staff see all. Insert
-- by a verified, active Main seller. The seller edits fields and moves status between
-- active and sold; hidden and removed are set only by moderate_content() (trigger in
-- m3_trg_listing). is_demo is not granted to clients.
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 80),
  price_mnt bigint not null check (price_mnt between 0 and 10000000000),
  category_id uuid not null references public.categories (id),
  city text not null check (char_length(btrim(city)) between 1 and 60),
  condition text not null check (condition in ('new', 'like_new', 'used', 'for_parts')),
  description text check (char_length(description) <= 2000),
  status text not null default 'active' check (status in ('active', 'sold', 'hidden', 'removed')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index listings_seller_idx on public.listings (seller_id, created_at desc);
create index listings_browse_idx on public.listings (created_at desc, id desc) where status = 'active';
create index listings_price_idx on public.listings (price_mnt, id) where status = 'active';
create index listings_title_trgm_idx on public.listings
  using gin (title extensions.gin_trgm_ops) where status = 'active';

alter table public.listings enable row level security;
alter table public.listings force row level security;

revoke all on table public.listings from public, anon, authenticated;
grant select on table public.listings to authenticated;
grant insert (seller_id, title, price_mnt, category_id, city, condition, description)
  on table public.listings to authenticated;
grant update (title, price_mnt, category_id, city, condition, description, status)
  on table public.listings to authenticated;

create policy listings_select_visible on public.listings for select to authenticated
  using (
    seller_id = auth.uid()
    or public.is_staff()
    or (status = 'active' and public.can_see_user(seller_id))
  );

create policy listings_insert_verified on public.listings for insert to authenticated
  with check (
    seller_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
  );

create policy listings_update_own on public.listings for update to authenticated
  using (seller_id = auth.uid() and status in ('active', 'sold'))
  with check (seller_id = auth.uid());

insert into public.categories (kind, slug, name_mn, sort) values
  ('listing', 'electronics', 'Электрон бараа', 10),
  ('listing', 'vehicles', 'Тээврийн хэрэгсэл', 20),
  ('listing', 'home', 'Гэр ахуй', 30),
  ('listing', 'clothing', 'Хувцас', 40),
  ('listing', 'kids', 'Хүүхдийн бараа', 50),
  ('listing', 'sports', 'Спорт', 60),
  ('listing', 'other', 'Бусад', 100);
