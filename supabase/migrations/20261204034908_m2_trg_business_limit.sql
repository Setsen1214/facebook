-- M2: business triggers (spec data 10.6, AC-M2-02, AC-M2-30).
-- At most 3 businesses per owner that are not removed. A new or changed category must be
-- an active business category; an unchanged inactive category stays valid.
create or replace function public.businesses_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('businesses:' || new.owner_id::text));
    if (select count(*) from public.businesses b
        where b.owner_id = new.owner_id and b.status <> 'removed') >= 3 then
      raise exception 'businesses: limit of 3 per owner' using errcode = 'P0001';
    end if;
  end if;
  if tg_op = 'INSERT' or new.category_id is distinct from old.category_id then
    if not exists (select 1 from public.categories c
                   where c.id = new.category_id and c.kind = 'business' and c.active) then
      raise exception 'businesses: category not available' using errcode = '23514';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.businesses_guard() from public, anon, authenticated;

create trigger businesses_guard
  before insert or update on public.businesses
  for each row execute function public.businesses_guard();
