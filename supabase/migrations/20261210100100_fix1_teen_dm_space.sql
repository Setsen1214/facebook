-- Review fix M1: a teen DM ('teen' conversation) is readable only while BOTH participants
-- are in the teen space. Once either leaves it (promotion to Main) the conversation and
-- its messages are hidden from both sides, realtime included (it applies the same select
-- policies). Staff never read DMs through RLS: reports keep a snapshot. A deleted teen
-- stays in the teen space, so the friend still sees the tombstones (AC-M5-22).
-- conversations.teen_closed_at records when the first participant left or was deleted;
-- the archive is purged 30 days after that.
alter table public.conversations add column teen_closed_at timestamptz;

create or replace function public.teen_pair_in_space(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.profiles p
          where p.id in (p_a, p_b) and p.space = 'teen') = 2;
$$;

revoke execute on function public.teen_pair_in_space(uuid, uuid) from public, anon, authenticated;

create or replace function public.conversation_space_ok(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select c.kind <> 'teen' or public.teen_pair_in_space(c.user_lo, c.user_hi)
                   from public.conversations c where c.id = p_conversation), true);
$$;

revoke execute on function public.conversation_space_ok(uuid) from public, anon;
grant execute on function public.conversation_space_ok(uuid) to authenticated, service_role;

create policy conversations_teen_space on public.conversations as restrictive for select to authenticated
  using (kind <> 'teen' or public.conversation_space_ok(id));

create policy messages_teen_space on public.messages as restrictive for select to authenticated
  using (public.conversation_space_ok(conversation_id));

-- Stamp teen_closed_at on the user's open teen conversations when they leave the space.
create or replace function public.teen_close_conversations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.space = 'teen' and (new.space <> 'teen' or (new.status = 'deleted' and old.status <> 'deleted')) then
    update public.conversations c set teen_closed_at = now()
      where c.kind = 'teen' and new.id in (c.user_lo, c.user_hi) and c.teen_closed_at is null;
  end if;
  return new;
end;
$$;

revoke execute on function public.teen_close_conversations() from public, anon, authenticated;

create trigger profiles_teen_close_conversations
  after update of space, status on public.profiles
  for each row execute function public.teen_close_conversations();

update public.conversations c set teen_closed_at = now()
  where c.kind = 'teen' and c.teen_closed_at is null and not public.teen_pair_in_space(c.user_lo, c.user_hi);

-- purge_teen_archives v2: drops teen conversations 30 days after EITHER participant left
-- the teen space (messages cascade).
create or replace function public.purge_teen_archives()
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  with gone as (
    delete from public.conversations c
    where c.kind = 'teen' and c.teen_closed_at < now() - interval '30 days'
    returning 1
  )
  select count(*)::integer from gone;
$$;

revoke execute on function public.purge_teen_archives() from public, anon, authenticated;
grant execute on function public.purge_teen_archives() to service_role;
