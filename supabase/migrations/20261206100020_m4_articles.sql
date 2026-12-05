-- M4: articles (spec data 6, AC-M4-02..05). Written only through publish_article() (a
-- writer of an approved outlet, 1-10 sources in the same transaction) and edited only
-- through edit_article() (correction summary, article_corrections row). published_at is
-- never changed after insert. Signed-in users read published articles; outlet members
-- and staff also read hidden ones. No delete: staff hide through moderate_content().
-- No engagement or boost column exists by design (AC-M4-05, AC-X-06).
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 2 and 80),
  title text not null check (char_length(btrim(title)) between 5 and 200),
  body text not null check (char_length(btrim(body)) between 20 and 20000),
  published_at timestamptz not null default now(),
  status text not null default 'published' check (status in ('published', 'hidden')),
  moderation_reason text check (char_length(moderation_reason) <= 500),
  updated_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index articles_outlet_idx on public.articles (outlet_id, published_at desc, id desc);
create index articles_feed_idx on public.articles (published_at desc, id desc) where status = 'published';

alter table public.articles enable row level security;
alter table public.articles force row level security;

revoke all on table public.articles from public, anon, authenticated;
grant select on table public.articles to authenticated;

create policy articles_select_visible on public.articles for select to authenticated
  using (
    status = 'published'
    or public.is_staff()
    or exists (select 1 from public.outlet_members m where m.outlet_id = articles.outlet_id and m.user_id = auth.uid())
  );
