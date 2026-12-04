-- M1: verifications (spec data 3, AC-M1-34..36, AC-M1-41). One row per user with the
-- verified state and the rejection counter. No image paths and no register number here.
-- Clients only read (owner, staff); decide_verification / unlock_verification write.
create table public.verifications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  verified boolean not null default false,
  verified_at timestamptz,
  reviewer_id uuid,
  method text check (method in ('manual_id')),
  reason text check (reason in ('blurry', 'mismatch', 'expired', 'other', 'duplicate')),
  rejection_count int not null default 0 check (rejection_count >= 0),
  locked boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (not verified or (verified_at is not null and method is not null))
);

alter table public.verifications enable row level security;
alter table public.verifications force row level security;

revoke all on table public.verifications from public, anon, authenticated;
grant select on table public.verifications to authenticated;

create policy verifications_select_own_or_staff
  on public.verifications for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
