-- M2: post_images (spec data 4, AC-M2-04). Visible as the post is. The author adds images
-- to an own visible post under media-public/posts/<uid>/; positions 0-3, so at most 4
-- (unique position plus the limit trigger in m2_trg_posts).
create table public.post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  path text not null check (char_length(path) <= 300),
  position smallint not null check (position between 0 and 3),
  created_at timestamptz not null default now(),
  unique (post_id, position)
);

alter table public.post_images enable row level security;
alter table public.post_images force row level security;

revoke all on table public.post_images from public, anon, authenticated;
grant select, delete on table public.post_images to authenticated;
grant insert (post_id, path, position) on table public.post_images to authenticated;

create policy post_images_select_as_post on public.post_images for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

create policy post_images_insert_author on public.post_images for insert to authenticated
  with check (
    path like 'posts/' || auth.uid()::text || '/%'
    and exists (select 1 from public.posts p
                where p.id = post_id and p.author_id = auth.uid() and p.status = 'visible')
  );

create policy post_images_delete_author on public.post_images for delete to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
