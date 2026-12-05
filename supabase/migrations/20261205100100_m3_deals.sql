-- M3: deals (spec data 5, AC-M3-05). One deal per listing and buyer. Participants and
-- staff read; rows are written only by start_deal() and confirm_deal(). completed_at is
-- set when both parties have confirmed.
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  seller_confirmed_at timestamptz,
  buyer_confirmed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (seller_id <> buyer_id),
  check (completed_at is null or (seller_confirmed_at is not null and buyer_confirmed_at is not null))
);

create index deals_seller_idx on public.deals (seller_id, created_at desc);
create index deals_buyer_idx on public.deals (buyer_id, created_at desc);

alter table public.deals enable row level security;
alter table public.deals force row level security;

revoke all on table public.deals from public, anon, authenticated;
grant select on table public.deals to authenticated;

create policy deals_select_participant on public.deals for select to authenticated
  using (auth.uid() in (seller_id, buyer_id) or public.is_staff());
