-- M3: scam-evidence bucket (spec data 9, AC-M3-16). Private, 4 MB, JPEG/PNG/WebP. Path:
-- <report_id>/<uuid>.<ext>. A verified, active Main user uploads before submitting (the
-- folder has no report yet) or into an own open report. Read: the reporter (uploader or
-- report owner) and staff; staff open files through short signed URLs from the admin
-- service. No update or delete by clients.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('scam-evidence', 'scam-evidence', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- True when the folder has no report yet or holds the caller's own open report. Security
-- definer: the scam_reports policy hides other users' reports from the caller.
create or replace function public.scam_folder_writable(p_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.scam_reports r
    where r.id::text = p_folder and (r.reporter_id <> auth.uid() or r.status <> 'open')
  );
$$;

revoke execute on function public.scam_folder_writable(text) from public, anon;
grant execute on function public.scam_folder_writable(text) to authenticated;

create policy scam_evidence_insert_reporter on storage.objects for insert to authenticated
  with check (
    bucket_id = 'scam-evidence'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
    and coalesce(public.my_space(), '') = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and public.scam_folder_writable((storage.foldername(name))[1])
  );

create policy scam_evidence_select_reporter_or_staff on storage.objects for select to authenticated
  using (
    bucket_id = 'scam-evidence'
    and (
      owner_id = auth.uid()::text
      or public.is_staff()
      or exists (
        select 1 from public.scam_reports r
        where r.id::text = (storage.foldername(name))[1] and r.reporter_id = auth.uid()
      )
    )
  );
