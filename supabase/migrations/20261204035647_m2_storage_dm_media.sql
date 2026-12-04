-- M2: dm-media bucket (spec data 9, AC-M2-23). Private, 4 MB, JPEG/PNG/WebP.
-- Path: <conversation_id>/<uuid>.<ext>. Participants read while no block exists between
-- them (signed URLs, 10 minutes, made by the service); a participant who may send
-- (can_send_message) uploads. No update or delete by clients.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dm-media', 'dm-media', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy dm_media_select_participant on storage.objects for select to authenticated
  using (
    bucket_id = 'dm-media'
    and exists (
      select 1 from public.conversations c
      where c.id::text = (storage.foldername(name))[1]
        and auth.uid() in (c.user_lo, c.user_hi)
        and not public.is_blocked_between(c.user_lo, c.user_hi)
    )
  );

create policy dm_media_insert_sender on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dm-media'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
    and exists (
      select 1 from public.conversations c
      where c.id::text = (storage.foldername(name))[1] and public.can_send_message(c.id)
    )
  );
