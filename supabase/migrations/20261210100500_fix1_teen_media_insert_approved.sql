-- Review fix L7: only an approved teen (linked, verified parent) may upload to teen-media,
-- the same rule as creating teen posts. Owner folder and WebP-only rules are unchanged.
alter policy teen_media_insert_own on storage.objects
  with check (bucket_id = 'teen-media' and public.teen_enabled() and public.my_space() = 'teen'
              and public.my_teen_approved()
              and name ~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.webp$'));
