-- Review fix L15: deleting a teen DM tombstones it for both participants as before, but the
-- body is kept for 30 days in teen_dm_retained, readable only by staff at aal2 (is_staff),
-- so a later report can still see grooming evidence. No foreign keys: the copy outlives an
-- archive purge. purge_teen_archives v3 also drops copies older than 30 days.
create table public.teen_dm_retained (
  message_id uuid primary key,
  conversation_id uuid not null,
  sender_id uuid,
  body text not null,
  sent_at timestamptz not null,
  deleted_at timestamptz not null default now()
);

create index teen_dm_retained_deleted_idx on public.teen_dm_retained (deleted_at);
create index teen_dm_retained_conversation_idx on public.teen_dm_retained (conversation_id);

alter table public.teen_dm_retained enable row level security;
alter table public.teen_dm_retained force row level security;
revoke all on table public.teen_dm_retained from public, anon, authenticated;
grant select on table public.teen_dm_retained to authenticated;

create policy teen_dm_retained_select_staff on public.teen_dm_retained for select to authenticated
  using (public.is_staff());

create or replace function public.messages_retain_teen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.deleted_at is null and new.deleted_at is not null and old.body is not null
     and exists (select 1 from public.conversations c where c.id = old.conversation_id and c.kind = 'teen') then
    insert into public.teen_dm_retained (message_id, conversation_id, sender_id, body, sent_at)
    values (old.id, old.conversation_id, old.sender_id, old.body, old.created_at)
    on conflict (message_id) do nothing;
  end if;
  return null;
end;
$$;

revoke execute on function public.messages_retain_teen() from public, anon, authenticated;

create trigger messages_retain_teen
  after update of deleted_at on public.messages
  for each row execute function public.messages_retain_teen();

create or replace function public.purge_teen_archives()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  delete from public.teen_dm_retained r where r.deleted_at < now() - interval '30 days';
  with gone as (
    delete from public.conversations c
    where c.kind = 'teen' and c.teen_closed_at < now() - interval '30 days'
    returning 1
  )
  select count(*)::integer into v_n from gone;
  return v_n;
end;
$$;

revoke execute on function public.purge_teen_archives() from public, anon, authenticated;
grant execute on function public.purge_teen_archives() to service_role;
