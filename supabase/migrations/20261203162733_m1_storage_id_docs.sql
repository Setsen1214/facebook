-- M1: id-docs bucket (spec data 9, AC-M1-30). Private, 4 MB, JPEG/PNG/WebP only.
-- Path: <uid>/<request_id>/<front|selfie>-<8 hex>.<jpg|png|webp>.
-- Insert: the owner, into their own folder, only while that request is an unsubmitted
-- draft. No select, update or delete policy: the owner cannot read the images back;
-- staff see them only through short-lived signed URLs made by the service role (audited);
-- the service role deletes them at decision and in the purge cron.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('id-docs', 'id-docs', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy id_docs_insert_owner_draft
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'id-docs'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/(front|selfie)-[0-9a-f]{8}\.(jpg|png|webp)$'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.verification_requests r
      where r.id::text = (storage.foldername(name))[2]
        and r.user_id = auth.uid()
        and r.status = 'pending'
        and r.submitted_at is null
    )
  );
