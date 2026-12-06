-- M5 follow-up: promote_teens(user) v2 (spec data 10.2, AC-M5-17, AC-M5-18, AC-M5-19). Same
-- as M5, except for friendships: accepted or dormant rows whose friend is already Main
-- become mutual follows (then 'removed'); accepted rows whose friend is still a teen become
-- 'dormant' (not 'accepted'), so the two users neither see nor contact each other while
-- they are in different spaces. The friend's own promotion later converts the dormant row.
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
      where v_id in (f.user_lo, f.user_hi) and f.status in ('accepted', 'dormant')
      on conflict do nothing;
    update public.teen_friendships f set status = 'removed', updated_at = now()
      where v_id in (f.user_lo, f.user_hi)
        and (f.status = 'pending' or (f.status in ('accepted', 'dormant') and exists (
              select 1 from public.profiles o
              where o.id = case when f.user_lo = v_id then f.user_hi else f.user_lo end and o.space = 'main')));
    update public.teen_friendships f set status = 'dormant', updated_at = now()
      where v_id in (f.user_lo, f.user_hi) and f.status = 'accepted';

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
