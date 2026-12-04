-- M2: search helpers and people search (AC-M2-13). Security invoker: every search reads
-- through the table policies (blocks, bans, teen isolation). Queries are 2-80 chars.
-- A match is a substring (ilike, wildcards escaped) or a trigram word match, so a
-- one-letter typo still finds a name. Keyset order: created_at desc, id desc.
create or replace function public.search_query(p_q text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := btrim(coalesce(p_q, ''));
begin
  if char_length(v) < 2 or char_length(v) > 80 then
    raise exception 'search: query must be 2-80 characters' using errcode = '22023';
  end if;
  return v;
end;
$$;

create or replace function public.search_like(p_q text)
returns text
language sql
immutable
set search_path = ''
as $$
  select '%' || replace(replace(replace(p_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
$$;

grant execute on function public.search_query(text) to authenticated;
grant execute on function public.search_like(text) to authenticated;

create or replace function public.search_people(
  p_q text, p_limit int default 15, p_ts timestamptz default null, p_id uuid default null
)
returns table (
  id uuid, handle text, display_name text, avatar_path text, city text, created_at timestamptz
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with q as (select public.search_query(p_q) as v)
  select p.id, p.handle::text, p.display_name, p.avatar_path, p.city, p.created_at
  from public.profiles p, q
  where p.space = 'main'
    and p.status in ('active', 'suspended')
    and not public.is_banned(p.id)
    and (p.display_name ilike public.search_like(q.v)
         or p.handle::text ilike public.search_like(q.v)
         or q.v <% p.display_name
         or q.v <% p.handle::text)
    and (p_ts is null or (p.created_at, p.id) < (p_ts, p_id))
  order by p.created_at desc, p.id desc
  limit least(greatest(coalesce(p_limit, 15), 1), 51);
$$;

revoke execute on function public.search_people(text, int, timestamptz, uuid) from public, anon;
grant execute on function public.search_people(text, int, timestamptz, uuid) to authenticated;
