-- M2: likes (spec data 4, AC-M2-07). One row per user per target (primary key), so a
-- double submit cannot create two rows. Only the owner reads own likes; counts come from
-- the counters. Insert: verified, active Main user on a visible target the user can see.
create table public.likes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create index likes_target_idx on public.likes (target_type, target_id);

alter table public.likes enable row level security;
alter table public.likes force row level security;

revoke all on table public.likes from public, anon, authenticated;
grant select, delete on table public.likes to authenticated;
grant insert (user_id, target_type, target_id) on table public.likes to authenticated;

create policy likes_select_own on public.likes for select to authenticated
  using (user_id = auth.uid());

create policy likes_insert_verified on public.likes for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and (
      (target_type = 'post' and exists (
        select 1 from public.posts p where p.id = target_id and p.status = 'visible'))
      or (target_type = 'comment' and exists (
        select 1 from public.comments c where c.id = target_id and c.status = 'visible'))
    )
  );

create policy likes_delete_own on public.likes for delete to authenticated
  using (user_id = auth.uid());
