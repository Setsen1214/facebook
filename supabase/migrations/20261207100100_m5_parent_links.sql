-- M5: parent_links (spec data 7, AC-M5-05..07). The raw parent email is never stored: only
-- a SHA-256 hex hash of the lower-cased email and of the one-time token (cleared once used).
-- Links expire after 7 days. Rows change only through the m5_fn_parent_link functions.
-- Select: the teen, the parent once linked, staff. Hashes are not granted to clients.
create table public.parent_links (
  id uuid primary key default gen_random_uuid(),
  teen_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.profiles (id) on delete cascade,
  parent_email_hash text check (parent_email_hash ~ '^[0-9a-f]{64}$'),
  token_hash text unique check (token_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'invited'
    check (status in ('invited', 'accepted', 'approved', 'rejected', 'revoked', 'expired')),
  birthdate_attested boolean not null default false,
  revoke_reason text check (revoke_reason in ('teen', 'parent', 'staff', 'promoted', 'deleted')),
  approved_at timestamptz,
  decided_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (teen_id <> parent_id),
  check (status <> 'approved' or (parent_id is not null and birthdate_attested))
);

create index parent_links_teen_idx on public.parent_links (teen_id, status);
create index parent_links_parent_idx on public.parent_links (parent_id, status);
create unique index parent_links_pair_approved_idx on public.parent_links (teen_id, parent_id)
  where status = 'approved';

alter table public.parent_links enable row level security;
alter table public.parent_links force row level security;

revoke all on table public.parent_links from public, anon, authenticated;
grant select (id, teen_id, parent_id, status, birthdate_attested, revoke_reason, approved_at,
  decided_at, expires_at, created_at) on table public.parent_links to authenticated;

create policy parent_links_select_party on public.parent_links for select to authenticated
  using (
    public.is_staff()
    or (public.teen_enabled() and (teen_id = auth.uid() or parent_id = auth.uid()))
  );
