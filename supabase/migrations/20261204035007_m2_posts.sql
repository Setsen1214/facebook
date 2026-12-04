-- M2: posts (spec data 4, AC-M2-04, AC-M2-05, AC-M2-08, AC-M2-15, AC-M2-29).
-- Select: author always, staff all, others only visible posts of users they can see
-- (both Main, no block, author not banned). Insert: verified, active Main author; a repost
-- must point at a post the caller can see and that is visible. Owner edits body (15-minute
-- window) and soft-deletes (status removed); the guard trigger is in m2_trg_posts.
-- Counters are written by triggers only. is_demo is not granted to clients.
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete set null,
  kind text not null default 'post' check (kind in ('post', 'supplier', 'partner', 'employee')),
  body text not null default '' check (char_length(body) <= 2000),
  repost_of uuid references public.posts (id) on delete set null,
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  like_count int not null default 0 check (like_count >= 0),
  comment_count int not null default 0 check (comment_count >= 0),
  edited_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index posts_feed_idx on public.posts (created_at desc, id desc) where status = 'visible';
create index posts_author_idx on public.posts (author_id, created_at desc, id desc);
create index posts_repost_idx on public.posts (repost_of) where repost_of is not null;

alter table public.posts enable row level security;
alter table public.posts force row level security;

revoke all on table public.posts from public, anon, authenticated;
grant select on table public.posts to authenticated;
grant insert (author_id, business_id, kind, body, repost_of) on table public.posts to authenticated;
grant update (body, status) on table public.posts to authenticated;

create policy posts_select_visible on public.posts for select to authenticated
  using (
    author_id = auth.uid()
    or public.is_staff()
    or (status = 'visible' and public.can_see_user(author_id))
  );

-- can_repost(id): the original is visible and its author is visible to the caller (a
-- policy may not query its own table, so this is a security definer helper).
create or replace function public.can_repost(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts o
    where o.id = p_post and o.status = 'visible'
      and (o.author_id = auth.uid() or public.can_see_user(o.author_id))
  );
$$;

revoke execute on function public.can_repost(uuid) from public, anon;
grant execute on function public.can_repost(uuid) to authenticated, service_role;

create policy posts_insert_verified on public.posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.my_space() = 'main'
    and public.is_verified(auth.uid())
    and public.is_active(auth.uid())
    and (business_id is null or public.owns_business(business_id))
    and (repost_of is null or public.can_repost(repost_of))
  );

create policy posts_update_own on public.posts for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());
