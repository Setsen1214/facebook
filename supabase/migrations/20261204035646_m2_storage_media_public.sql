-- M2: media-public bucket (spec data 9, AC-M2-04). Public read through unguessable
-- paths, 4 MB, JPEG/PNG/WebP. Path: <kind>/<uid>/<uuid>.<ext>, kinds posts, listings,
-- products, news. Write: verified, active Main owner in their own folder. Delete: owner,
-- staff. Select (API listing, needed for delete) only on own folder or staff, so paths of
-- other users cannot be enumerated; public reads go through the public URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media-public', 'media-public', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy media_public_insert_verified on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media-public'
    and name ~ '^(posts|listings|products|news)/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
  );

create policy media_public_delete_owner_or_staff on storage.objects for delete to authenticated
  using (
    bucket_id = 'media-public'
    and ((storage.foldername(name))[2] = auth.uid()::text or public.is_staff())
  );

create policy media_public_select_owner_or_staff on storage.objects for select to authenticated
  using (
    bucket_id = 'media-public'
    and ((storage.foldername(name))[2] = auth.uid()::text or public.is_staff())
  );
