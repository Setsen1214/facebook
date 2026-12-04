-- M2: follows (spec data 4, AC-M2-14, AC-M2-15). Visible to the two users and staff.
-- Insert: own row, both Main, followee active, not self, no block either way.
create table public.follows (
  follower_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create index follows_followee_idx on public.follows (followee_id);

alter table public.follows enable row level security;
alter table public.follows force row level security;

revoke all on table public.follows from public, anon, authenticated;
grant select, delete on table public.follows to authenticated;
grant insert (follower_id, followee_id) on table public.follows to authenticated;

create policy follows_select_party_or_staff on public.follows for select to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid() or public.is_staff());

create policy follows_insert_own on public.follows for insert to authenticated
  with check (
    follower_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_active(auth.uid())
    and public.is_active(followee_id)
    and public.can_see_user(followee_id)
  );

create policy follows_delete_own on public.follows for delete to authenticated
  using (follower_id = auth.uid());

-- A block removes follows in both directions (spec data 10.6).
create or replace function public.blocks_drop_follows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.follows f
  where (f.follower_id = new.blocker_id and f.followee_id = new.blocked_id)
     or (f.follower_id = new.blocked_id and f.followee_id = new.blocker_id);
  return new;
end;
$$;

revoke execute on function public.blocks_drop_follows() from public, anon, authenticated;

create trigger blocks_drop_follows
  after insert on public.blocks
  for each row execute function public.blocks_drop_follows();
