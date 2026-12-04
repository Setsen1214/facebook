-- M2: conversations (spec data 4, AC-M2-22, AC-M2-24). One row per user pair and kind
-- (user_lo < user_hi). Participants select; nobody inserts directly: open_conversation()
-- applies the rules. No update or delete. Staff have no access (reports carry snapshots).
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_lo uuid not null references public.profiles (id) on delete cascade,
  user_hi uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'main' check (kind in ('main', 'market', 'teen')),
  created_by uuid not null references public.profiles (id) on delete cascade,
  last_message_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (user_lo < user_hi),
  unique (user_lo, user_hi, kind)
);

create index conversations_hi_idx on public.conversations (user_hi);

alter table public.conversations enable row level security;
alter table public.conversations force row level security;

revoke all on table public.conversations from public, anon, authenticated;
grant select on table public.conversations to authenticated;

create policy conversations_select_participant on public.conversations
  for select to authenticated
  using (auth.uid() in (user_lo, user_hi));

-- conversation_peer(id): the other participant when the caller takes part, else null.
create or replace function public.conversation_peer(p_conversation uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case when c.user_lo = auth.uid() then c.user_hi
              when c.user_hi = auth.uid() then c.user_lo end
  from public.conversations c where c.id = p_conversation;
$$;

revoke execute on function public.conversation_peer(uuid) from public, anon;
grant execute on function public.conversation_peer(uuid) to authenticated, service_role;

-- can_send_message(id): caller takes part in a Main conversation, is a verified, active
-- Main user, and no block exists between the two (AC-M2-22, AC-M2-26).
create or replace function public.can_send_message(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation and c.kind = 'main' and auth.uid() in (c.user_lo, c.user_hi)
  )
  and public.my_space() = 'main'
  and public.is_verified(auth.uid())
  and public.is_active(auth.uid())
  and not public.is_blocked_between(auth.uid(), public.conversation_peer(p_conversation));
$$;

revoke execute on function public.can_send_message(uuid) from public, anon;
grant execute on function public.can_send_message(uuid) to authenticated, service_role;
