-- M2: comments (spec data 4, AC-M2-06, AC-M2-15). Visible as the parent post is (security
-- invoker subquery), and only between users who can see each other. Insert: verified,
-- active Main author on a visible post; one reply level to a visible, unblocked parent
-- (trigger in m2_trg_counters; a policy may not query its own table).
-- Delete: author, post author, staff. Status changes only through moderate_content().
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  like_count int not null default 0 check (like_count >= 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index comments_post_idx on public.comments (post_id, parent_id, created_at, id);
create index comments_author_idx on public.comments (author_id);

alter table public.comments enable row level security;
alter table public.comments force row level security;

revoke all on table public.comments from public, anon, authenticated;
grant select, delete on table public.comments to authenticated;
grant insert (post_id, author_id, parent_id, body) on table public.comments to authenticated;

create policy comments_select_visible on public.comments for select to authenticated
  using (
    author_id = auth.uid()
    or public.is_staff()
    or (
      status = 'visible'
      and public.can_see_user(author_id)
      and exists (select 1 from public.posts p where p.id = post_id)
    )
  );

create policy comments_insert_verified on public.comments for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id and p.status = 'visible')
  );

create policy comments_delete_owner_post_author_staff on public.comments
  for delete to authenticated
  using (
    author_id = auth.uid()
    or public.is_staff()
    or exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
  );
