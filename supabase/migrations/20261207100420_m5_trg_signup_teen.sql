-- M5: handle_new_user v2 (spec data 10.6, AC-M5-01, AC-M5-02, AC-M5-16). Same as M1 plus
-- the teen path: ages 13-15 need the flag `teen_space` (else teen_space_off) and a free
-- slot under TEEN_SIGNUP_CAP (else teen_cap_reached). Both errors abort the auth insert,
-- so nothing is created. A teen also gets teen_profiles (display name, handle code) and
-- teen_settings rows. The trigger itself (on_auth_user_created) is unchanged.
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
    if coalesce(btrim(v_meta -> 'consents' ->> v_kind), '') <> '' then
      insert into public.consents (user_id, kind, version)
      values (new.id, v_kind, left(btrim(v_meta -> 'consents' ->> v_kind), 40));
    end if;
  end loop;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
