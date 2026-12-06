-- Review fix M5: the demo seed no longer flips the global teen_space flag. Instead the
-- service role pre-registers each demo teen email (seed_allow_teen); handle_new_user v4
-- lets exactly that one '@demo.invalid' signup into the teen space while the flag is off
-- and consumes the entry. Client JWTs can neither write the table nor call the RPC, and
-- real 13-15 signups stay closed during seeding. Entries expire after 10 minutes. A public
-- signup racing for an entry gets an '@demo.invalid' account that can never confirm its
-- email, so it can never sign in.
create table public.seed_teen_allow (
  email text primary key check (email like '%@demo.invalid'),
  expires_at timestamptz not null default now() + interval '10 minutes'
);

alter table public.seed_teen_allow enable row level security;
alter table public.seed_teen_allow force row level security;
revoke all on table public.seed_teen_allow from public, anon, authenticated;

create or replace function public.seed_allow_teen(p_email text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from public.seed_teen_allow where expires_at < now();
  insert into public.seed_teen_allow (email) values (lower(p_email))
  on conflict (email) do update set expires_at = now() + interval '10 minutes';
$$;

revoke execute on function public.seed_allow_teen(text) from public, anon, authenticated;
grant execute on function public.seed_allow_teen(text) to service_role;

-- handle_new_user v4: v3 plus the one-shot seed entry on the teen path.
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
  v_seed boolean;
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
    delete from public.seed_teen_allow a
      where a.email = lower(new.email) and a.expires_at > now() returning true into v_seed;
    if not public.teen_enabled() and not coalesce(v_seed, false) then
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
