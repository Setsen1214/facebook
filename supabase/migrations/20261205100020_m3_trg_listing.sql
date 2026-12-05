-- M3: listing triggers (spec data 10.6, AC-M3-02, AC-M3-15). A client may set status only
-- to active or sold; hidden and removed come from moderate_content() (app.moderation).
-- A new or changed category must be an active listing category. At most 6 images.
create or replace function public.listings_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.category_id is distinct from old.category_id then
    if not exists (select 1 from public.categories c
                   where c.id = new.category_id and c.kind = 'listing' and c.active) then
      raise exception 'listings: category not available' using errcode = '23514';
    end if;
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status
     and coalesce(auth.jwt() ->> 'role', '') = 'authenticated'
     and coalesce(current_setting('app.moderation', true), '') <> 'on'
     and new.status not in ('active', 'sold') then
    raise exception 'listings: status change not allowed' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.listings_guard() from public, anon, authenticated;

create trigger listings_guard
  before insert or update on public.listings
  for each row execute function public.listings_guard();

create or replace function public.listing_images_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('listing_images:' || new.listing_id::text));
  if (select count(*) from public.listing_images i where i.listing_id = new.listing_id) >= 6 then
    raise exception 'listing_images: limit of 6 per listing' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.listing_images_limit() from public, anon, authenticated;

create trigger listing_images_limit
  before insert on public.listing_images
  for each row execute function public.listing_images_limit();
