-- M2: moderation_actions (spec data 4, AC-M2-21). Written only by moderate_content();
-- staff read them. The content owner sees the reason through the target row
-- (moderation_reason) and a notification.
create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('post', 'comment', 'business')),
  target_id uuid not null,
  action text not null check (action in ('hide', 'remove', 'restore')),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  actor_id uuid,
  report_id uuid references public.reports (id) on delete set null,
  created_at timestamptz not null default now()
);

create index moderation_actions_target_idx on public.moderation_actions (target_type, target_id, created_at desc);

alter table public.moderation_actions enable row level security;
alter table public.moderation_actions force row level security;

revoke all on table public.moderation_actions from public, anon, authenticated;
grant select on table public.moderation_actions to authenticated;

create policy moderation_actions_select_staff on public.moderation_actions
  for select to authenticated
  using (public.is_staff());
