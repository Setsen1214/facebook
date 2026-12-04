-- M2: reports (spec data 4, AC-M2-19, AC-M2-20, AC-M2-25). Any active user files a report
-- under their own id (rate limit in the action). The reporter sees own rows without the
-- snapshot or staff fields; staff read details through report_details(). Priority,
-- status and snapshot are set by the trigger; decisions only through decide_report().
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'profile', 'business',
    'message', 'listing', 'article', 'note', 'teen_post', 'teen_group', 'scam')),
  target_id uuid not null,
  reason text not null check (reason in ('spam', 'harassment', 'scam', 'impersonation',
    'minor_safety', 'hate', 'other')),
  note text check (char_length(note) <= 1000),
  priority text not null default 'normal' check (priority in ('normal', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'upheld', 'dismissed')),
  decided_by uuid,
  decided_at timestamptz,
  decision_reason text check (char_length(decision_reason) <= 500),
  snapshot jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index reports_queue_idx on public.reports (status, priority, created_at);
create index reports_reporter_idx on public.reports (reporter_id, created_at desc);

alter table public.reports enable row level security;
alter table public.reports force row level security;

revoke all on table public.reports from public, anon, authenticated;
grant select (id, reporter_id, target_type, target_id, reason, note, priority, status,
  decided_at, created_at) on table public.reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, note) on table public.reports to authenticated;

create policy reports_select_own_or_staff on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_staff());

create policy reports_insert_own on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and public.is_active(auth.uid()));

-- Priority and snapshot (spec data 10.6). Urgent for minor_safety and teen-space targets.
-- A message report must come from a participant and snapshots the last 20 messages.
create or replace function public.reports_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conv uuid;
begin
  new.status := 'open';
  new.priority := case
    when new.reason = 'minor_safety' or new.target_type in ('teen_post', 'teen_group')
      or (new.target_type = 'profile'
          and exists (select 1 from public.profiles p where p.id = new.target_id and p.space = 'teen'))
      then 'urgent'
    else 'normal' end;
  if new.target_type = 'message' then
    select m.conversation_id into v_conv from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where m.id = new.target_id and new.reporter_id in (c.user_lo, c.user_hi);
    if v_conv is null then
      raise exception 'reports: not a participant' using errcode = '42501';
    end if;
    new.snapshot := (select jsonb_agg(to_jsonb(x) order by x.created_at) from (
      select m.id, m.sender_id, m.body, m.image_path, m.created_at from public.messages m
      where m.conversation_id = v_conv order by m.created_at desc limit 20) x);
  elsif new.target_type = 'post' then
    new.snapshot := (select jsonb_build_object('author_id', p.author_id, 'body', p.body, 'kind', p.kind)
                     from public.posts p where p.id = new.target_id);
  elsif new.target_type = 'comment' then
    new.snapshot := (select jsonb_build_object('author_id', c.author_id, 'body', c.body, 'post_id', c.post_id)
                     from public.comments c where c.id = new.target_id);
  end if;
  return new;
end;
$$;

revoke execute on function public.reports_prepare() from public, anon, authenticated;

create trigger reports_prepare
  before insert on public.reports
  for each row execute function public.reports_prepare();
