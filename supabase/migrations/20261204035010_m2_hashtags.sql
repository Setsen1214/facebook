-- M2: hashtags and post_hashtags (spec data 4, AC-M2-09). Written only by the posts
-- trigger (m2_trg_posts). Tags: unicode letters, digits, underscore, 1-30 chars.
create table public.hashtags (
  id uuid primary key default gen_random_uuid(),
  tag extensions.citext not null unique check (char_length(tag) between 1 and 30),
  created_at timestamptz not null default now()
);

create table public.post_hashtags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id uuid not null references public.hashtags (id) on delete cascade,
  primary key (post_id, tag_id)
);

create index post_hashtags_tag_idx on public.post_hashtags (tag_id, post_id);

alter table public.hashtags enable row level security;
alter table public.hashtags force row level security;
alter table public.post_hashtags enable row level security;
alter table public.post_hashtags force row level security;

revoke all on table public.hashtags from public, anon, authenticated;
revoke all on table public.post_hashtags from public, anon, authenticated;
grant select on table public.hashtags to authenticated;
grant select on table public.post_hashtags to authenticated;

create policy hashtags_select_all on public.hashtags for select to authenticated
  using (true);

create policy post_hashtags_select_as_post on public.post_hashtags for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
