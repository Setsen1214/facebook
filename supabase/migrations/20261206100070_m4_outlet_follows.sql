-- M4: outlet_follows (spec data 6, AC-M4-05). Owner only: the user follows approved
-- outlets and reads and deletes own rows. The /news default scope uses these rows.
create table public.outlet_follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, outlet_id)
);

create index outlet_follows_outlet_idx on public.outlet_follows (outlet_id);

alter table public.outlet_follows enable row level security;
alter table public.outlet_follows force row level security;

revoke all on table public.outlet_follows from public, anon, authenticated;
grant select, delete on table public.outlet_follows to authenticated;
grant insert (user_id, outlet_id) on table public.outlet_follows to authenticated;

create policy outlet_follows_select_own on public.outlet_follows for select to authenticated
  using (user_id = auth.uid());

create policy outlet_follows_insert_own on public.outlet_follows for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.outlets o where o.id = outlet_id and o.status = 'approved')
  );

create policy outlet_follows_delete_own on public.outlet_follows for delete to authenticated
  using (user_id = auth.uid());
