-- M1: is_active_source(slug) and record_source_visit(slug) (spec data 3, 10.5,
-- AC-M1-24, AC-M1-25).
-- is_active_source: boolean only, callable by anyone (the proxy checks a ?ref slug before
-- setting the cookie; slugs are printed on QR codes anyway).
-- record_source_visit: +1 on today's counter (Asia/Ulaanbaatar) of an active source.
-- Service role only: the visit route dedupes per cookie per day before calling it.
create or replace function public.is_active_source(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.sources s where s.slug = p_slug and s.active);
$$;

revoke execute on function public.is_active_source(text) from public;
grant execute on function public.is_active_source(text) to anon, authenticated, service_role;

create or replace function public.record_source_visit(p_slug text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select s.id into v_id from public.sources s where s.slug = p_slug and s.active;
  if v_id is null then
    return false;
  end if;
  insert into public.source_visits as v (source_id, day, count)
  values (v_id, (now() at time zone 'Asia/Ulaanbaatar')::date, 1)
  on conflict (source_id, day) do update set count = v.count + 1;
  return true;
end;
$$;

revoke execute on function public.record_source_visit(text) from public, anon, authenticated;
grant execute on function public.record_source_visit(text) to service_role;
