-- M3: listing_images (spec data 5, AC-M3-02). Visible as the listing is. The seller adds
-- images to an own active listing under media-public/listings/<uid>/; positions 0-5, so
-- at most 6 (unique position plus the limit trigger in m3_trg_listing).
create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path text not null check (char_length(path) <= 300),
  position smallint not null check (position between 0 and 5),
  created_at timestamptz not null default now(),
  unique (listing_id, position)
);

alter table public.listing_images enable row level security;
alter table public.listing_images force row level security;

revoke all on table public.listing_images from public, anon, authenticated;
grant select, delete on table public.listing_images to authenticated;
grant insert (listing_id, path, position) on table public.listing_images to authenticated;

create policy listing_images_select_as_listing on public.listing_images for select to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id));

create policy listing_images_insert_seller on public.listing_images for insert to authenticated
  with check (
    path like 'listings/' || auth.uid()::text || '/%'
    and exists (select 1 from public.listings l
                where l.id = listing_id and l.seller_id = auth.uid() and l.status = 'active')
  );

create policy listing_images_delete_seller on public.listing_images for delete to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid()));
