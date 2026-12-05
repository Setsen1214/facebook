-- M4: outlets (spec data 6, AC-M4-01, AC-M4-02, AC-M4-11). A verified Main user applies
-- through apply_outlet() (consent row, certificate in outlet-docs, max 1 pending per
-- user). Approved outlets are readable by every signed-in user; the applicant reads own
-- rows and staff read all. cert_path is not granted to clients: staff open it through
-- open_outlet_cert() (audited). Status changes only through decide_outlet().
create table public.outlets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  description text not null check (char_length(btrim(description)) between 20 and 1000),
  cert_path text check (char_length(cert_path) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  applicant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  decided_by uuid,
  decision_reason text check (char_length(decision_reason) <= 500),
  decided_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index outlets_one_pending_idx on public.outlets (applicant_id) where status = 'pending';
create index outlets_queue_idx on public.outlets (status, created_at);

alter table public.outlets enable row level security;
alter table public.outlets force row level security;

revoke all on table public.outlets from public, anon, authenticated;
grant select (id, name, slug, description, status, applicant_id, decision_reason, decided_at,
  is_demo, created_at) on table public.outlets to authenticated;

create policy outlets_select_visible on public.outlets for select to authenticated
  using (status = 'approved' or applicant_id = auth.uid() or public.is_staff());

-- Staff only, audited: the certificate path of one application (for a signed URL).
create or replace function public.open_outlet_cert(p_id uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if not public.is_staff() then
    raise exception 'open_outlet_cert: staff only' using errcode = '42501';
  end if;
  select o.cert_path into v_path from public.outlets o where o.id = p_id;
  if v_path is not null then
    perform public.write_audit('view_outlet_cert', 'outlet', p_id::text, '{}'::jsonb, null);
  end if;
  return v_path;
end;
$$;

revoke execute on function public.open_outlet_cert(uuid) from public, anon;
grant execute on function public.open_outlet_cert(uuid) to authenticated;
