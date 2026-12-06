-- M6: invite_links (spec data 8, AC-M6-01, AC-M6-02). One row per personal invite link
-- `?ref=invite-<short id>`. Each link has its own `sources` row (kind 'invite') so the
-- existing ref cookie and per-source counts work; stats group all invite sources under one
-- "invites" label (m6_views_stats_invites). Written only by create_invite(). No delete.
create table public.invite_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  source_id uuid not null unique references public.sources (id) on delete cascade,
  code text not null unique check (code ~ '^invite-[a-z0-9]{8,12}$'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index invite_links_owner_idx on public.invite_links (owner_id, created_at);

alter table public.invite_links enable row level security;
alter table public.invite_links force row level security;

revoke all on table public.invite_links from public, anon, authenticated;
grant select on table public.invite_links to authenticated;

create policy invite_links_select_own on public.invite_links for select to authenticated
  using (owner_id = auth.uid() or public.is_staff());
