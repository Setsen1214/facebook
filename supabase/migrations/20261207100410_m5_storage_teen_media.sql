-- M5: teen-media bucket (spec data 9, AC-M5-20). Private, 4 MB, WebP only, path
-- <uid>/<uuid>.webp. A teen-space owner uploads to their own folder. Read: the owner,
-- teens who can see the post the image belongs to, teens who can see the profile whose
-- avatar it is, staff. Main users, parents and anon read nothing. Signed URLs (10 min)
-- are made by the service. No client update; the owner may delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('teen-media', 'teen-media', false, 4194304, array['image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy teen_media_insert_own on storage.objects for insert to authenticated
  with check (
    bucket_id = 'teen-media'
    and public.teen_enabled()
    and public.my_space() = 'teen'
    and name ~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.webp$')
  );

create policy teen_media_select on storage.objects for select to authenticated
  using (
    bucket_id = 'teen-media'
    and (
      public.is_staff()
      or (public.teen_enabled() and public.my_space() = 'teen' and (
            (storage.foldername(name))[1] = auth.uid()::text
            or exists (select 1 from public.teen_post_images i
                       where i.path = objects.name and public.teen_can_view_post(i.post_id))
            or exists (select 1 from public.teen_profiles t
                       where t.avatar_path = objects.name and public.teen_profile_visible(auth.uid(), t.user_id))))
    )
  );

create policy teen_media_delete_own on storage.objects for delete to authenticated
  using (
    bucket_id = 'teen-media'
    and public.teen_enabled()
    and (storage.foldername(name))[1] = auth.uid()::text
  );
