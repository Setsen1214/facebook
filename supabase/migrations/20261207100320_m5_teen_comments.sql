-- M5: teen_comments (spec data 7, AC-M5-04, AC-M5-09). An approved teen comments on a
-- visible post they can see. Read as the post (minus hidden comments and blocked authors);
-- the author deletes own; staff hide through decide_teen_content. No parent access.
create table public.teen_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.teen_posts (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index teen_comments_post_idx on public.teen_comments (post_id, created_at);

alter table public.teen_comments enable row level security;
alter table public.teen_comments force row level security;

revoke all on table public.teen_comments from public, anon, authenticated;
grant select, delete on table public.teen_comments to authenticated;
grant insert (post_id, author_id, body) on table public.teen_comments to authenticated;

create policy teen_comments_select on public.teen_comments for select to authenticated
  using (
    public.is_staff()
    or (public.teen_can_view_post(post_id)
        and (author_id = auth.uid()
             or (status = 'visible' and not public.teen_blocked_between(auth.uid(), author_id))))
  );

create policy teen_comments_insert_approved on public.teen_comments for insert to authenticated
  with check (
    public.teen_enabled() and author_id = auth.uid() and public.my_space() = 'teen'
    and public.is_teen_approved(auth.uid())
    and public.teen_can_view_post(post_id)
    and exists (select 1 from public.teen_posts p where p.id = post_id and p.status = 'visible')
  );

create policy teen_comments_delete_own on public.teen_comments for delete to authenticated
  using (public.teen_enabled() and author_id = auth.uid());
