-- M2: open_conversation(other) (spec data 10.5, AC-M2-22, AC-M2-26). Both users verified,
-- age 16 or more, in Main, active and not blocked. If either is under 18 a follow must
-- exist in either direction. Returns the existing or new Main conversation id. Errors
-- carry a stable message for the service: not_allowed, not_verified, blocked, age_rule.
create or replace function public.open_conversation(p_other uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
  v_min_age int;
begin
  if v_me is null or p_other is null or p_other = v_me then
    raise exception 'open_conversation: not_allowed' using errcode = '42501';
  end if;
  if (select count(*) from public.profiles p
      where p.id in (v_me, p_other) and p.space = 'main') <> 2
     or not public.is_active(v_me) or not public.is_active(p_other) then
    raise exception 'open_conversation: not_allowed' using errcode = '42501';
  end if;
  if not public.is_verified(v_me) or not public.is_verified(p_other) then
    raise exception 'open_conversation: not_verified' using errcode = '42501';
  end if;
  if public.is_blocked_between(v_me, p_other) then
    raise exception 'open_conversation: blocked' using errcode = '42501';
  end if;
  select min(public.user_age(pp.birthdate)) into v_min_age
    from public.profile_private pp where pp.user_id in (v_me, p_other);
  if v_min_age is null or v_min_age < 16 then
    raise exception 'open_conversation: age_rule' using errcode = '42501';
  end if;
  if v_min_age < 18 and not exists (
    select 1 from public.follows f
    where (f.follower_id = v_me and f.followee_id = p_other)
       or (f.follower_id = p_other and f.followee_id = v_me)
  ) then
    raise exception 'open_conversation: age_rule' using errcode = '42501';
  end if;

  insert into public.conversations (user_lo, user_hi, kind, created_by)
  values (least(v_me, p_other), greatest(v_me, p_other), 'main', v_me)
  on conflict (user_lo, user_hi, kind) do nothing;
  select c.id into v_id from public.conversations c
    where c.user_lo = least(v_me, p_other) and c.user_hi = greatest(v_me, p_other) and c.kind = 'main';
  return v_id;
end;
$$;

revoke execute on function public.open_conversation(uuid) from public, anon;
grant execute on function public.open_conversation(uuid) to authenticated;
