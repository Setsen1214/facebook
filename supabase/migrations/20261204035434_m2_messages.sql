-- M2: messages (spec data 4, AC-M2-22..26). Participants read messages while no block
-- exists between them; staff, parents and others never do. Insert through the RLS rules
-- in can_send_message(). The recipient may set read_at; the sender may set deleted_at,
-- which clears body and image (guard trigger). Realtime publishes inserts and updates.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text check (char_length(body) <= 2000),
  image_path text check (char_length(image_path) <= 300),
  read_at timestamptz,
  deleted_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (deleted_at is not null or char_length(btrim(body)) > 0 or image_path is not null)
);

create index messages_conversation_idx on public.messages (conversation_id, created_at desc, id desc);

alter table public.messages enable row level security;
alter table public.messages force row level security;

revoke all on table public.messages from public, anon, authenticated;
grant select on table public.messages to authenticated;
grant insert (conversation_id, sender_id, body, image_path) on table public.messages to authenticated;
grant update (read_at, deleted_at) on table public.messages to authenticated;

create policy messages_select_participant on public.messages for select to authenticated
  using (
    public.conversation_peer(conversation_id) is not null
    and not public.is_blocked_between(auth.uid(), public.conversation_peer(conversation_id))
  );

create policy messages_insert_sender on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.can_send_message(conversation_id)
    and (image_path is null or image_path like conversation_id::text || '/%')
  );

create policy messages_update_participant on public.messages for update to authenticated
  using (public.conversation_peer(conversation_id) is not null)
  with check (public.conversation_peer(conversation_id) is not null);

create or replace function public.messages_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    if new.read_at is distinct from old.read_at
       and (old.sender_id = auth.uid() or old.read_at is not null) then
      raise exception 'messages: only the recipient marks read' using errcode = '42501';
    end if;
    if new.deleted_at is distinct from old.deleted_at
       and (old.sender_id <> auth.uid() or old.deleted_at is not null) then
      raise exception 'messages: only the sender deletes' using errcode = '42501';
    end if;
  end if;
  if new.deleted_at is not null then
    new.body := null;
    new.image_path := null;
  end if;
  return new;
end;
$$;

create trigger messages_guard
  before update on public.messages
  for each row execute function public.messages_guard();

create or replace function public.messages_touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return null;
end;
$$;

revoke execute on function public.messages_touch_conversation() from public, anon, authenticated;

create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.messages_touch_conversation();

alter publication supabase_realtime add table public.messages;
