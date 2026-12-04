-- M1: sources (spec data 3, AC-M1-24, AC-M1-27). Campaign / QR / invite sources for the
-- `?ref=<slug>` cookie and per-source stats. Admins create and update them (RLS); every
-- write is audited by the admin service. Staff read all columns; anonymous visitors only
-- learn whether a slug is active (is_active_source) and, in Part E, the public view.
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  kind text not null default 'qr' check (kind in ('campaign', 'qr', 'invite')),
  owner_id uuid references public.profiles (id) on delete set null,
  active boolean not null default true,
  is_demo boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.sources enable row level security;
alter table public.sources force row level security;

revoke all on table public.sources from public, anon, authenticated;
grant select on table public.sources to authenticated;
grant insert (slug, label, kind) on table public.sources to authenticated;
grant update (label, active) on table public.sources to authenticated;

create policy sources_select_staff
  on public.sources for select to authenticated
  using (public.is_staff());

create policy sources_insert_admin
  on public.sources for insert to authenticated
  with check (public.has_role('admin'));

create policy sources_update_admin
  on public.sources for update to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

-- Admin create with its audit row in one transaction (AC-M1-18, AC-M1-27). Security
-- invoker: the insert policy above decides (admin only); write_audit() records the actor.
create or replace function public.create_source(p_slug text, p_label text, p_kind text default 'qr')
returns uuid
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.sources (slug, label, kind) values (p_slug, p_label, p_kind)
  returning id into v_id;
  perform public.write_audit('source_create', 'source', v_id::text,
    jsonb_build_object('slug', p_slug, 'kind', p_kind), null);
  return v_id;
end;
$$;

revoke execute on function public.create_source(text, text, text) from public, anon;
grant execute on function public.create_source(text, text, text) to authenticated;
