-- M0: user_age(birthdate): whole years on the Asia/Ulaanbaatar calendar day (spec data 1).
create or replace function public.user_age(birthdate date)
returns integer
language sql
stable
set search_path = ''
as $$
  select extract(
    year from pg_catalog.age((now() at time zone 'Asia/Ulaanbaatar')::date, birthdate)
  )::integer;
$$;

revoke execute on function public.user_age(date) from public, anon;
grant execute on function public.user_age(date) to authenticated, service_role;
