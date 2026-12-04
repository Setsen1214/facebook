-- M1: birthdate rules on profile_private (spec data 3 and 10.6, AC-M1-03).
-- Insert: age under 13 on the Asia/Ulaanbaatar date raises (also blocks direct API signups).
-- Update: the birthdate can never change.
create or replace function public.profile_private_birthdate_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.birthdate is null or new.birthdate > (now() at time zone 'Asia/Ulaanbaatar')::date then
      raise exception 'invalid_birthdate' using errcode = '22023';
    end if;
    if public.user_age(new.birthdate) < 13 then
      raise exception 'age_restricted' using errcode = '23514';
    end if;
  elsif new.birthdate is distinct from old.birthdate then
    raise exception 'birthdate_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.profile_private_birthdate_guard() from public, anon, authenticated;

create trigger profile_private_birthdate_guard
  before insert or update on public.profile_private
  for each row execute function public.profile_private_birthdate_guard();
