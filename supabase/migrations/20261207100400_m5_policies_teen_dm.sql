-- M5: teen DMs (spec data 7 "Teen DMs", AC-M5-10, AC-M5-11). Reuse conversations/messages
-- with kind 'teen': both approved teens, accepted friends, no teen block, dm_allowed on both
-- sides, flag on. Parents and staff have no select (participants only, unchanged). After a
-- promotion the conversation stays readable by the two users but nobody can send.
create or replace function public.teen_can_dm(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.teen_enabled()
    and p_a <> p_b
    and public.is_teen_approved(p_a) and public.is_teen_approved(p_b)
    and public.teen_are_friends(p_a, p_b)
    and not public.teen_blocked_between(p_a, p_b)
    and (select count(*) from public.teen_settings s where s.teen_id in (p_a, p_b) and s.dm_allowed) = 2;
$$;

revoke execute on function public.teen_can_dm(uuid, uuid) from public, anon;
grant execute on function public.teen_can_dm(uuid, uuid) to authenticated, service_role;

-- can_send_message v2: Main rule unchanged; teen conversations use teen_can_dm.
create or replace function public.can_send_message(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case (select c.kind from public.conversations c
               where c.id = p_conversation and auth.uid() in (c.user_lo, c.user_hi))
    when 'main' then public.my_space() = 'main'
      and public.is_verified(auth.uid())
      and public.is_active(auth.uid())
      and not public.is_blocked_between(auth.uid(), public.conversation_peer(p_conversation))
    when 'teen' then public.my_space() = 'teen'
      and public.teen_can_dm(auth.uid(), public.conversation_peer(p_conversation))
    else false end;
$$;

-- open_teen_conversation(other): existing or new teen conversation with an allowed friend.
create or replace function public.open_teen_conversation(p_other uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
begin
  if v_me is null or public.my_space() is distinct from 'teen' or not public.teen_can_dm(v_me, p_other) then
    raise exception 'open_teen_conversation: not_allowed' using errcode = '42501';
  end if;
  insert into public.conversations (user_lo, user_hi, kind, created_by)
  values (least(v_me, p_other), greatest(v_me, p_other), 'teen', v_me)
  on conflict (user_lo, user_hi, kind) do nothing;
  select c.id into v_id from public.conversations c
    where c.user_lo = least(v_me, p_other) and c.user_hi = greatest(v_me, p_other) and c.kind = 'teen';
  return v_id;
end;
$$;

revoke execute on function public.open_teen_conversation(uuid) from public, anon;
grant execute on function public.open_teen_conversation(uuid) to authenticated;

-- With the flag off, teen conversations and their messages are not readable at all.
create or replace function public.conversation_flag_ok(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select c.kind <> 'teen' or public.teen_enabled()
                   from public.conversations c where c.id = p_conversation), true);
$$;

revoke execute on function public.conversation_flag_ok(uuid) from public, anon;
grant execute on function public.conversation_flag_ok(uuid) to authenticated, service_role;

create policy conversations_teen_flag on public.conversations as restrictive for select to authenticated
  using (kind <> 'teen' or public.teen_enabled());

create policy messages_teen_flag on public.messages as restrictive for select to authenticated
  using (public.conversation_flag_ok(conversation_id));
