-- Review fix H1: handle_new_user v3. A signup must carry all three signup consents
-- (terms, privacy, cross_border) in its metadata, else consent_required aborts the auth
-- insert. This closes direct `/auth/v1/signup` calls that skip the app's register form.
-- Versions are not compared here: the app logs src/config/consent-versions.ts values.
-- Everything else is unchanged from v2 (m5_trg_signup_teen).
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
  v_space text;
begin
  if coalesce(v_meta ->> 'birthdate', '') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'invalid_birthdate' using errcode = '22023';
  end if;
  v_birthdate := (v_meta ->> 'birthdate')::date;

  foreach v_kind in array array['terms', 'privacy', 'cross_border'] loop
    if coalesce(btrim(v_meta -> 'consents' ->> v_kind), '') = '' then
      raise exception 'consent_required' using errcode = '22023';
    end if;
  end loop;
  v_space := case when public.user_age(v_birthdate) >= 16 then 'main' else 'teen' end;

  if v_ref is not null and v_ref !~ '^[a-z0-9-]{2,40}$' then
    v_ref := null;
  end if;

  insert into public.profile_private (user_id, birthdate, ref_source)
  values (new.id, v_birthdate, v_ref);

  if v_space = 'teen' then
    if not public.teen_enabled() then
      raise exception 'teen_space_off' using errcode = 'P0001';
    end if;
    perform public.take_teen_signup_slot();
  end if;

  insert into public.profiles (id, handle, display_name, space)
  values (new.id, 'u' || substr(replace(new.id::text, '-', ''), 1, 12), v_name, v_space);

  if v_space = 'teen' then
    insert into public.teen_profiles (user_id, display_name, handle_code)
    values (new.id, coalesce(nullif(left(v_name, 50), ''), 'Найз'), public.new_teen_handle_code());
    insert into public.teen_settings (teen_id) values (new.id);
  end if;

  insert into public.user_roles (user_id, role) values (new.id, 'user');

  foreach v_kind in array array['terms', 'privacy', 'cross_border'] loop
    insert into public.consents (user_id, kind, version)
    values (new.id, v_kind, left(btrim(v_meta -> 'consents' ->> v_kind), 40));
  end loop;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
