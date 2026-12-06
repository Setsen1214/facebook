-- M5: promote_teens(user) (spec data 10.2, AC-M5-17, AC-M5-18, AC-M5-19). Moves every teen
-- (or only p_user) who is 16 or older on the Asia/Ulaanbaatar calendar into Main, in one
-- transaction, idempotently. The teen display name moves to profiles; the avatar is not
-- copied (it lives in the private teen-media bucket). Parent links are revoked (promoted),
-- groups and teen settings dropped, accepted friendships become mutual follows when the
-- friend is already Main (else kept for the friend's own promotion). Verification stays
-- false. Teen content stops being visible because every teen read rule needs both users in
-- the teen space. Called by pg_cron daily and by touch_login() for the caller.
create or replace function public.promote_teens(p_user uuid default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_n integer := 0;
begin
  for v_id in
    select p.id from public.profiles p
    join public.profile_private pp on pp.user_id = p.id
    where p.space = 'teen' and public.user_age(pp.birthdate) >= 16
      and (p_user is null or p.id = p_user)
    for update of p
  loop
    update public.profiles p
      set space = 'main',
          display_name = coalesce((select t.display_name from public.teen_profiles t where t.user_id = v_id), p.display_name)
      where p.id = v_id;
    update public.parent_links
      set status = 'revoked', revoke_reason = 'promoted', token_hash = null, parent_email_hash = null, decided_at = now()
      where teen_id = v_id and status in ('invited', 'accepted', 'approved');

    insert into public.follows (follower_id, followee_id)
      select x.a, x.b from public.teen_friendships f
      join public.profiles o on o.id = case when f.user_lo = v_id then f.user_hi else f.user_lo end and o.space = 'main'
      cross join lateral (values (v_id, o.id), (o.id, v_id)) as x(a, b)
      where v_id in (f.user_lo, f.user_hi) and f.status = 'accepted'
      on conflict do nothing;
    update public.teen_friendships f set status = 'removed', updated_at = now()
      where v_id in (f.user_lo, f.user_hi)
        and (f.status = 'pending' or (f.status = 'accepted' and exists (
              select 1 from public.profiles o
              where o.id = case when f.user_lo = v_id then f.user_hi else f.user_lo end and o.space = 'main')));

    delete from public.teen_group_members where user_id = v_id;
    delete from public.teen_blocks where blocker_id = v_id;
    delete from public.teen_settings where teen_id = v_id;
    delete from public.teen_profiles where user_id = v_id;
    perform public.notify(v_id, 'system', null, 'promotion', null);
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

revoke execute on function public.promote_teens(uuid) from public, anon, authenticated;
grant execute on function public.promote_teens(uuid) to service_role;
