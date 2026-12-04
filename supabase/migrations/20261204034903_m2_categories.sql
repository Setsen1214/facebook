-- M2: categories (spec data 4, AC-M2-30). Read by authenticated users; written only by
-- the admin service (service role, with audit). A deactivated category stays on existing
-- items but cannot be chosen for new ones (trigger in m2_trg_business_limit).
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('business', 'listing')),
  slug text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  name_mn text not null check (char_length(btrim(name_mn)) between 2 and 60),
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (kind, slug)
);

alter table public.categories enable row level security;
alter table public.categories force row level security;

revoke all on table public.categories from public, anon, authenticated;
grant select on table public.categories to authenticated;

create policy categories_select_all on public.categories for select to authenticated
  using (true);

insert into public.categories (kind, slug, name_mn, sort) values
  ('business', 'food', 'Хоол, кафе', 10),
  ('business', 'retail', 'Худалдаа', 20),
  ('business', 'services', 'Үйлчилгээ', 30),
  ('business', 'construction', 'Барилга', 40),
  ('business', 'transport', 'Тээвэр', 50),
  ('business', 'education', 'Боловсрол', 60),
  ('business', 'it', 'Мэдээллийн технологи', 70),
  ('business', 'other', 'Бусад', 100);
