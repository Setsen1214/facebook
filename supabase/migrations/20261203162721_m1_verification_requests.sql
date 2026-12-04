-- M1: verification_requests (spec data 3, AC-M1-30, AC-M1-32, AC-M1-41).
-- Flow: the owner inserts a draft (consent logged, Main, active, not verified, not
-- locked); uploads the two images to id-docs/<uid>/<id>/; submit_verification() stores
-- the paths and submitted_at. At most one pending row per user (partial unique index).
-- Paths are nulled at decision; images_purged_at marks that the objects are gone (the
-- service deletes them after the decision, the purge cron retries).
create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'expired')),
  front_path text,
  selfie_path text,
  submitted_at timestamptz,
  decided_at timestamptz,
  reviewer_id uuid,
  reason_code text check (reason_code in ('blurry', 'mismatch', 'expired', 'other', 'duplicate')),
  reason_note text check (char_length(reason_note) <= 500),
  flagged_duplicate boolean not null default false,
  images_purged_at timestamptz,
  created_at timestamptz not null default now(),
  check (status = 'pending' or (front_path is null and selfie_path is null))
);

create unique index verification_requests_one_pending
  on public.verification_requests (user_id) where status = 'pending';
create index verification_requests_queue_idx
  on public.verification_requests (submitted_at) where status = 'pending';

alter table public.verification_requests enable row level security;
alter table public.verification_requests force row level security;

-- Paths, reviewer and the duplicate flag are not granted to clients: the owner sees status
-- and reason; staff screens read the rest through staff-only functions or the service role.
revoke all on table public.verification_requests from public, anon, authenticated;
grant select (id, user_id, status, submitted_at, decided_at, reason_code, reason_note, created_at)
  on table public.verification_requests to authenticated;
grant insert (user_id) on table public.verification_requests to authenticated;

create policy verification_requests_select_own_or_staff
  on public.verification_requests for select to authenticated
  using (user_id = auth.uid() or public.is_staff());

create policy verification_requests_insert_own_draft
  on public.verification_requests for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and public.my_space() = 'main'
    and public.is_active(auth.uid())
    and exists (select 1 from public.consents c
                where c.user_id = auth.uid() and c.kind = 'id_verification')
    and not exists (select 1 from public.verifications v
                    where v.user_id = auth.uid() and (v.verified or v.locked))
  );
