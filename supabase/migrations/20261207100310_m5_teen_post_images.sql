-- M5: teen_post_images (spec data 7, AC-M5-12). Up to 4 images in the private teen-media
-- bucket under the author's folder. Added only by the author to their own pending image
-- post (has_images); readable as the post.
create table public.teen_post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.teen_posts (id) on delete cascade,
  path text not null check (char_length(path) <= 300),
  position smallint not null check (position between 0 and 3),
  created_at timestamptz not null default now(),
  unique (post_id, position)
);

alter table public.teen_post_images enable row level security;
alter table public.teen_post_images force row level security;

revoke all on table public.teen_post_images from public, anon, authenticated;
grant select on table public.teen_post_images to authenticated;
grant insert (post_id, path, position) on table public.teen_post_images to authenticated;

create policy teen_post_images_select on public.teen_post_images for select to authenticated
  using (public.is_staff() or public.teen_can_view_post(post_id));

create policy teen_post_images_insert_author on public.teen_post_images for insert to authenticated
  with check (
    public.teen_enabled()
    and path ~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.webp$')
    and exists (select 1 from public.teen_posts p where p.id = post_id and p.author_id = auth.uid()
                and p.has_images and p.status = 'pending')
  );
