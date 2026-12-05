-- M4: anonymize_news(uid) (spec data 10.5, AC-M1-20 extended, plan T-M4-04). Called only
-- by anonymize_user() v8. Outlets are organisations and stay; a pending application of
-- the user is rejected and its certificate path cleared; memberships and follows are
-- deleted. Published articles stay as outlet records with the byline replaced; notes
-- keep their place but the body becomes a tombstone and they are hidden (labels only,
-- corrections history untouched). Ratings and the cluster row are deleted.
create or replace function public.anonymize_news(p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update public.outlets
    set status = 'rejected', cert_path = null, decided_at = now(), decision_reason = 'applicant deleted'
    where applicant_id = p_uid and status = 'pending';
  delete from public.outlet_members where user_id = p_uid;
  delete from public.outlet_follows where user_id = p_uid;
  update public.articles set author_name = 'Устгагдсан хэрэглэгч' where author_id = p_uid;
  update public.context_notes
    set body = 'Устгагдсан хэрэглэгчийн тэмдэглэл.', status = 'hidden'
    where author_id = p_uid;
  delete from public.note_ratings where rater_id = p_uid;
  delete from public.note_rater_clusters where rater_id = p_uid;
end;
$$;

revoke execute on function public.anonymize_news(uuid) from public, anon, authenticated;
grant execute on function public.anonymize_news(uuid) to service_role;
