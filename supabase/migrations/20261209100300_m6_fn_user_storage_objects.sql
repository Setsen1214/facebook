-- M6: user_storage_objects(uid) (spec data 10.5 anonymize_user: "the service then deletes
-- the auth user and storage folders"; TODO ANON_STORAGE_OUTLET_DOCS). Every Storage object
-- the user uploaded (owner) or that sits in the user's own folder, in every bucket: avatars,
-- media-public (posts, listings, products, news), dm-media, id-docs, scam-evidence,
-- outlet-docs (pending certificates) and teen-media. Evidence of an upheld scam report is
-- kept (the report itself is kept as a public record). Service role only; the anonymize
-- cron removes the listed objects through the Storage API before anonymize_user().
create or replace function public.user_storage_objects(p_uid uuid)
returns table (bucket text, path text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id::text, o.name::text
  from storage.objects o
  where o.bucket_id in ('avatars', 'media-public', 'dm-media', 'id-docs', 'scam-evidence', 'outlet-docs', 'teen-media')
    and (
      coalesce(o.owner_id, o.owner::text) = p_uid::text
      or (o.bucket_id in ('avatars', 'id-docs', 'teen-media') and split_part(o.name, '/', 1) = p_uid::text)
      or (o.bucket_id = 'media-public' and split_part(o.name, '/', 2) = p_uid::text)
    )
    and not (o.bucket_id = 'scam-evidence' and exists (
      select 1 from public.scam_reports r
      where r.id::text = split_part(o.name, '/', 1) and r.status = 'upheld'))
  order by 1, 2;
$$;

revoke execute on function public.user_storage_objects(uuid) from public, anon, authenticated;
grant execute on function public.user_storage_objects(uuid) to service_role;
