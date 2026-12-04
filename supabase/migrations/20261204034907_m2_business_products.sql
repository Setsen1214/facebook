-- M2: business_products (spec data 4, AC-M2-03). Visible as the business is; written by
-- the business owner only. Price in whole tugrik.
create table public.business_products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  price_mnt int not null check (price_mnt >= 0),
  image_path text check (char_length(image_path) <= 300),
  description text check (char_length(description) <= 1000),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index business_products_business_idx on public.business_products (business_id, created_at);

alter table public.business_products enable row level security;
alter table public.business_products force row level security;

revoke all on table public.business_products from public, anon, authenticated;
grant select, delete on table public.business_products to authenticated;
grant insert (business_id, name, price_mnt, image_path, description)
  on table public.business_products to authenticated;
grant update (name, price_mnt, image_path, description)
  on table public.business_products to authenticated;

-- owns_business(id): the caller owns the business and it is not removed.
create or replace function public.owns_business(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses b
    where b.id = p_business and b.owner_id = auth.uid() and b.status <> 'removed'
  );
$$;

revoke execute on function public.owns_business(uuid) from public, anon;
grant execute on function public.owns_business(uuid) to authenticated, service_role;

-- Select through the businesses policy (security invoker subquery).
create policy business_products_select_as_business on public.business_products
  for select to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id));

create policy business_products_insert_owner on public.business_products
  for insert to authenticated
  with check (public.owns_business(business_id) and public.is_active(auth.uid()));

create policy business_products_update_owner on public.business_products
  for update to authenticated
  using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

create policy business_products_delete_owner on public.business_products
  for delete to authenticated
  using (public.owns_business(business_id));
