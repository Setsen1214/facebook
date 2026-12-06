-- M5: friend requests (spec data 7, AC-M5-04, AC-M5-09, AC-M5-10). Only approved teens.
-- A teen is found by exact handle code, or by user id when both share an active group.
-- Errors: teen_space_off, not_allowed, not_approved, not_found, requests_off, exists.
create or replace function public.teen_request_friend(p_handle_code text default null, p_user uuid default null)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_other uuid;
  v_row public.teen_friendships;
begin
  if not public.teen_enabled() then raise exception 'teen_space_off' using errcode = '42501'; end if;
  if v_me is null or public.my_space() is distinct from 'teen' then raise exception 'not_allowed' using errcode = '42501'; end if;
  if not public.is_teen_approved(v_me) then raise exception 'not_approved' using errcode = '42501'; end if;
  if p_handle_code is not null then
    select t.user_id into v_other from public.teen_profiles t where t.handle_code = upper(btrim(p_handle_code));
  elsif p_user is not null and exists (
      select 1 from public.teen_group_members a
      join public.teen_group_members b on b.group_id = a.group_id and b.user_id = p_user
      join public.teen_groups g on g.id = a.group_id and g.status = 'active'
      where a.user_id = v_me) then
    v_other := p_user;
  end if;
  if v_other is null or v_other = v_me or not public.is_teen_approved(v_other)
     or public.teen_blocked_between(v_me, v_other) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if (select count(*) from public.teen_settings s
      where s.teen_id in (v_me, v_other) and s.friend_requests_allowed) <> 2 then
    raise exception 'requests_off' using errcode = '42501';
  end if;
  select * into v_row from public.teen_friendships f
    where f.user_lo = least(v_me, v_other) and f.user_hi = greatest(v_me, v_other) for update;
  if v_row.id is not null and v_row.status in ('pending', 'accepted') then
    raise exception 'exists' using errcode = 'P0001';
  end if;
  insert into public.teen_friendships (user_lo, user_hi, requested_by)
    values (least(v_me, v_other), greatest(v_me, v_other), v_me)
    on conflict (user_lo, user_hi) do update
      set status = 'pending', requested_by = v_me, updated_at = now()
    returning id into v_row.id;
  return v_row.id;
end;
$$;

revoke execute on function public.teen_request_friend(text, uuid) from public, anon;
grant execute on function public.teen_request_friend(text, uuid) to authenticated;

-- The other party accepts or declines a pending request.
create or replace function public.teen_respond_friend(p_id uuid, p_accept boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.teen_enabled() or not public.is_teen_approved(auth.uid()) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.teen_friendships
    set status = case when p_accept then 'accepted' else 'declined' end, updated_at = now()
    where id = p_id and status = 'pending' and requested_by <> auth.uid()
      and auth.uid() in (user_lo, user_hi)
      and not public.teen_blocked_between(user_lo, user_hi);
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end;
$$;

revoke execute on function public.teen_respond_friend(uuid, boolean) from public, anon;
grant execute on function public.teen_respond_friend(uuid, boolean) to authenticated;

-- Either teen removes; a linked parent removes one of the teen's friendships.
create or replace function public.teen_remove_friend(p_other uuid, p_teen uuid default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_teen uuid := coalesce(p_teen, auth.uid());
begin
  if not public.teen_enabled()
     or not ((v_teen = auth.uid() and public.my_space() = 'teen') or public.is_parent_of(auth.uid(), v_teen)) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.teen_friendships set status = 'removed', updated_at = now()
    where user_lo = least(v_teen, p_other) and user_hi = greatest(v_teen, p_other)
      and status in ('pending', 'accepted');
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end;
$$;

revoke execute on function public.teen_remove_friend(uuid, uuid) from public, anon;
grant execute on function public.teen_remove_friend(uuid, uuid) to authenticated;
