-- M1: admin_audit_log (spec data 3, AC-M1-18). Insert only through write_audit().
-- Select: admin. Nobody can update a row; delete is allowed only for rows older than
-- 2 years (retention purge, spec 6.2), for every role including the service role.
create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null check (action ~ '^[a-z][a-z0-9_]{1,62}$'),
  target_type text not null check (target_type ~ '^[a-z][a-z0-9_]{1,62}$'),
  target_id text check (char_length(target_id) <= 200),
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object')
    check (not (details ?| array[
      'email', 'password', 'birthdate', 'phone', 'register_number', 'ip', 'token'
    ])),
  created_at timestamptz not null default now()
);

comment on table public.admin_audit_log is
  'Admin actions with ids only, no PII. Immutable; purged after 2 years.';

create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
create index admin_audit_log_target_idx on public.admin_audit_log (target_type, target_id);

alter table public.admin_audit_log enable row level security;
alter table public.admin_audit_log force row level security;

revoke all on table public.admin_audit_log from public, anon, authenticated;
grant select on table public.admin_audit_log to authenticated;

create policy admin_audit_log_select_admin
  on public.admin_audit_log
  for select
  to authenticated
  using (public.has_role('admin'));

create or replace function public.admin_audit_log_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and old.created_at < now() - interval '2 years' then
    return old;
  end if;
  raise exception 'admin_audit_log is append-only' using errcode = '42501';
end;
$$;

create trigger admin_audit_log_immutable
  before update or delete on public.admin_audit_log
  for each row execute function public.admin_audit_log_immutable();
