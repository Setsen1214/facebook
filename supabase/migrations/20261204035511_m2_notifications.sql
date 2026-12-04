-- M2: notifications (spec data 4, AC-M2-16, AC-M2-17). The recipient reads own rows and
-- sets read_at; rows are written only by notify() from triggers and staff functions.
-- notify() skips self, muted actors and blocked pairs. Realtime publishes inserts.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('follow', 'like', 'comment', 'reply', 'mention', 'message',
    'repost', 'verification', 'report_outcome', 'deal', 'review', 'system')),
  actor_id uuid references public.profiles (id) on delete cascade,
  target_type text check (char_length(target_type) <= 30),
  target_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc, id desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
alter table public.notifications force row level security;

revoke all on table public.notifications from public, anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (read_at) on table public.notifications to authenticated;

create policy notifications_select_own on public.notifications for select to authenticated
  using (user_id = auth.uid());

create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.notify(
  p_user uuid, p_type text, p_actor uuid, p_target_type text, p_target_id uuid
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_user = p_actor then
    return;
  end if;
  if p_actor is not null and (
    public.is_blocked_between(p_user, p_actor)
    or exists (select 1 from public.mutes m where m.muter_id = p_user and m.muted_id = p_actor)
  ) then
    return;
  end if;
  insert into public.notifications (user_id, type, actor_id, target_type, target_id)
  values (p_user, p_type, p_actor, p_target_type, p_target_id);
end;
$$;

revoke execute on function public.notify(uuid, text, uuid, text, uuid) from public, anon, authenticated;

alter publication supabase_realtime add table public.notifications;
