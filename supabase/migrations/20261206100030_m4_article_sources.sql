-- M4: article_sources (spec data 6, AC-M4-03). 1-10 per article, written only by
-- publish_article(). The URL must be http or https (javascript:, data: and the rest are
-- rejected by the check). Visible exactly when the article is visible.
create table public.article_sources (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 120),
  url text not null check (char_length(url) <= 2000 and url ~* '^https?://[^[:space:]/?#]+[^[:space:]]*$'),
  position smallint not null default 0 check (position between 0 and 9),
  created_at timestamptz not null default now()
);

create index article_sources_article_idx on public.article_sources (article_id, position);

alter table public.article_sources enable row level security;
alter table public.article_sources force row level security;

revoke all on table public.article_sources from public, anon, authenticated;
grant select on table public.article_sources to authenticated;

create policy article_sources_select_as_article on public.article_sources for select to authenticated
  using (exists (select 1 from public.articles a where a.id = article_id));
