-- M5: teen_posts (spec data 7, AC-M5-04, AC-M5-12). Only approved teens post. Text posts
-- start visible; posts announced with images (has_images) start pending until staff
-- approve (decide_teen_content). Visible to the author and to approved teens who are the
-- author's accepted friends (no group) or members of the active group; staff all.
-- Linked parents have no access (orchestrator rule). No client updates; author may delete.
create table public.teen_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  group_id uuid references public.teen_groups (id) on delete cascade,
  kind text not null check (kind in ('lifestyle', 'hobby', 'homework')),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  has_images boolean not null default false,
  status text not null default 'visible' check (status in ('pending', 'visible', 'hidden', 'removed')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index teen_posts_feed_idx on public.teen_posts (status, created_at desc, id desc);
create index teen_posts_author_idx on public.teen_posts (author_id, created_at desc);
create index teen_posts_group_idx on public.teen_posts (group_id, created_at desc) where group_id is not null;

alter table public.teen_posts enable row level security;
alter table public.teen_posts force row level security;

revoke all on table public.teen_posts from public, anon, authenticated;
grant select, delete on table public.teen_posts to authenticated;
grant insert (author_id, group_id, kind, body, has_images) on table public.teen_posts to authenticated;

-- teen_post_visible(viewer, author, group, status): the read rule, shared by the policies
-- of posts, images, comments and the teen-media bucket.
create or replace function public.teen_post_visible(p_viewer uuid, p_author uuid, p_group uuid, p_status text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.teen_enabled()
    and exists (select 1 from public.profiles p where p.id = p_viewer and p.space = 'teen')
    and (p_viewer = p_author
      or (p_status = 'visible' and public.is_teen_approved(p_viewer)
          and exists (select 1 from public.profiles a where a.id = p_author and a.space = 'teen')
          and not public.teen_blocked_between(p_viewer, p_author)
          and ((p_group is null and public.teen_are_friends(p_viewer, p_author))
            or (p_group is not null and public.is_teen_group_member(p_viewer, p_group)
                and public.teen_group_active(p_group)))));
$$;

revoke execute on function public.teen_post_visible(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.teen_post_visible(uuid, uuid, uuid, text) to authenticated, service_role;

create or replace function public.teen_can_view_post(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.teen_posts p where p.id = p_post
                 and public.teen_post_visible(auth.uid(), p.author_id, p.group_id, p.status));
$$;

revoke execute on function public.teen_can_view_post(uuid) from public, anon;
grant execute on function public.teen_can_view_post(uuid) to authenticated, service_role;

create policy teen_posts_select on public.teen_posts for select to authenticated
  using (public.is_staff() or public.teen_post_visible(auth.uid(), author_id, group_id, status));

create policy teen_posts_insert_approved on public.teen_posts for insert to authenticated
  with check (
    public.teen_enabled() and author_id = auth.uid() and public.my_space() = 'teen'
    and public.is_teen_approved(auth.uid())
    and (group_id is null or (public.is_teen_group_member(auth.uid(), group_id) and public.teen_group_active(group_id)))
  );

create policy teen_posts_delete_own on public.teen_posts for delete to authenticated
  using (public.teen_enabled() and author_id = auth.uid());

create or replace function public.teen_posts_prepare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    new.status := case when new.has_images then 'pending' else 'visible' end;
    new.moderation_reason := null;
  end if;
  return new;
end;
$$;

create trigger teen_posts_prepare before insert on public.teen_posts
  for each row execute function public.teen_posts_prepare();
