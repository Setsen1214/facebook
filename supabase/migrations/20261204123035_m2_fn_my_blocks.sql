-- my_blocks() / my_mutes(): the caller's OWN block and mute lists for /settings/privacy
-- (AC-M2-15, AC-M2-16). Security definer because profiles RLS hides a blocked user from
-- the blocker; the rows are always filtered by auth.uid(), so this is never a general
-- lookup: no parameter can name another user. Returns only handle, display name and
-- avatar path. Authenticated callers only.

create or replace function public.my_blocks()
returns table (user_id uuid, handle text, display_name text, avatar_path text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.handle::text, p.display_name, p.avatar_path, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc
  limit 500;
$$;

create or replace function public.my_mutes()
returns table (user_id uuid, handle text, display_name text, avatar_path text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.handle::text, p.display_name, p.avatar_path, m.created_at
  from public.mutes m
  join public.profiles p on p.id = m.muted_id
  where m.muter_id = auth.uid()
  order by m.created_at desc
  limit 500;
$$;

revoke execute on function public.my_blocks() from public, anon;
revoke execute on function public.my_mutes() from public, anon;
grant execute on function public.my_blocks() to authenticated;
grant execute on function public.my_mutes() to authenticated;
