-- M1: signup trigger on auth.users (spec data 10.6, AC-M1-01, AC-M1-04, AC-M1-22).
-- Metadata contract (src/types/auth.ts SignupMetadata):
--   display_name, birthdate (YYYY-MM-DD), ref_source?, consents { terms, privacy, cross_border }: version.
-- Creates profile_private (under-13 raises there), profiles (space by age), user_roles(user)
-- and one consents row per known consent kind. A `role` key in metadata is ignored.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_birthdate date;
  v_ref text := v_meta ->> 'ref_source';
  v_name text := btrim(coalesce(v_meta ->> 'display_name', ''));
  v_kind text;
begin
  if coalesce(v_meta ->> 'birthdate', '') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'invalid_birthdate' using errcode = '22023';
  end if;
  v_birthdate := (v_meta ->> 'birthdate')::date;

  if v_ref is not null and v_ref !~ '^[a-z0-9-]{2,40}$' then
    v_ref := null;
  end if;

  insert into public.profile_private (user_id, birthdate, ref_source)
  values (new.id, v_birthdate, v_ref);

  insert into public.profiles (id, handle, display_name, space)
  values (
    new.id,
    'u' || substr(replace(new.id::text, '-', ''), 1, 12),
    v_name,
    case when public.user_age(v_birthdate) >= 16 then 'main' else 'teen' end
  );

  insert into public.user_roles (user_id, role) values (new.id, 'user');

  foreach v_kind in array array['terms', 'privacy', 'cross_border'] loop
    if coalesce(btrim(v_meta -> 'consents' ->> v_kind), '') <> '' then
      insert into public.consents (user_id, kind, version)
      values (new.id, v_kind, left(btrim(v_meta -> 'consents' ->> v_kind), 40));
    end if;
  end loop;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
