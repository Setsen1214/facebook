-- M3: anonymize_market(uid) (spec data 10.5, AC-M1-20 extended, AC-M3-16). Called only by
-- anonymize_user() v7. Listings become removed tombstones without images; deals and
-- reviews stay (they point at the tombstone profile); scam reports stay with the
-- reporter id replaced by a tombstone uuid (evidence kept for staff); the user's own
-- responses are tombstoned; the trust score row is deleted.
create or replace function public.anonymize_market(p_uid uuid, p_tomb uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform set_config('app.moderation', 'on', true);
  delete from public.listing_images i using public.listings l
    where i.listing_id = l.id and l.seller_id = p_uid;
  update public.listings
    set title = 'Устгагдсан', description = null, city = '-', status = 'removed', moderation_reason = null
    where seller_id = p_uid;
  perform set_config('app.moderation', 'off', true);

  update public.reviews set body = null where author_id = p_uid;
  update public.scam_reports set reporter_id = p_tomb where reporter_id = p_uid;
  update public.scam_responses set body = 'Устгагдсан хэрэглэгчийн хариу.' where author_id = p_uid;
  delete from public.trust_scores where user_id = p_uid;
end;
$$;

revoke execute on function public.anonymize_market(uuid, uuid) from public, anon, authenticated;
grant execute on function public.anonymize_market(uuid, uuid) to service_role;
