-- M3: reviews (spec data 5, AC-M3-06). Read by Main users who can see the author. A party
-- of a completed deal reviews the counterparty once (unique per deal and author). No
-- update by anyone; staff remove through the service role. is_demo is not granted.
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  body text check (char_length(body) <= 1000),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (deal_id, author_id),
  check (author_id <> subject_id)
);

create index reviews_subject_idx on public.reviews (subject_id, created_at desc);

alter table public.reviews enable row level security;
alter table public.reviews force row level security;

revoke all on table public.reviews from public, anon, authenticated;
grant select on table public.reviews to authenticated;
grant insert (deal_id, author_id, subject_id, stars, body) on table public.reviews to authenticated;

create policy reviews_select_main on public.reviews for select to authenticated
  using (author_id = auth.uid() or subject_id = auth.uid() or public.is_staff()
         or public.can_see_user(author_id));

create policy reviews_insert_party on public.reviews for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_active(auth.uid())
    and exists (
      select 1 from public.deals d
      where d.id = deal_id and d.completed_at is not null
        and ((d.seller_id = auth.uid() and d.buyer_id = subject_id)
          or (d.buyer_id = auth.uid() and d.seller_id = subject_id))
    )
  );
