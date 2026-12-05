-- M4: outlet-docs bucket (spec data 9, AC-M4-01). Private, 4 MB, JPEG/PNG/WebP or PDF.
-- Path: <outlet_id>/<uuid>.<ext>. A verified, active Main user uploads the certificate
-- before applying (the folder has no outlet yet) or into an own pending application.
-- Only staff read (through short signed URLs, after open_outlet_cert() audits the view)
-- and delete (the admin service deletes the file at the decision). No client update.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('outlet-docs', 'outlet-docs', false, 4194304,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- True when the folder has no outlet yet or holds the caller's own pending application.
create or replace function public.outlet_folder_writable(p_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.outlets o
    where o.id::text = p_folder and (o.applicant_id <> auth.uid() or o.status <> 'pending')
  );
$$;

revoke execute on function public.outlet_folder_writable(text) from public, anon;
grant execute on function public.outlet_folder_writable(text) to authenticated;

create policy outlet_docs_insert_applicant on storage.objects for insert to authenticated
  with check (
    bucket_id = 'outlet-docs'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
    and coalesce(public.my_space(), '') = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and public.outlet_folder_writable((storage.foldername(name))[1])
  );

create policy outlet_docs_select_staff on storage.objects for select to authenticated
  using (bucket_id = 'outlet-docs' and public.is_staff());

create policy outlet_docs_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'outlet-docs' and public.is_staff());
