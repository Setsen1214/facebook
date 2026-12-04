-- M2: admin_search_users(q, limit, after) (AC-M2-29). Admin only (aal2 through has_role).
-- A query with '@' matches the login email exactly (case-insensitive; the email is never
-- returned). Otherwise handle prefix or display-name substring, wildcards escaped.
-- Keyset order: created_at desc, id desc; the caller fetches limit + 1 (clamped 1-51).
create or replace function public.admin_search_users(
  p_q text, p_limit int default 16, p_after_ts timestamptz default null, p_after_id uuid default null
)
returns table (id uuid, handle text, display_name text, space text, status text,
  role text, verified boolean, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_q text := btrim(coalesce(p_q, ''));
  v_like text := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');
begin
  if not public.has_role('admin') then
    raise exception 'admin_search_users: admin only' using errcode = '42501';
  end if;
  if char_length(v_q) < 2 or char_length(v_q) > 80 then
    raise exception 'admin_search_users: query length' using errcode = '22023';
  end if;
  return query
    select p.id, p.handle::text, p.display_name, p.space, p.status,
      coalesce(ur.role, 'user'), public.is_verified(p.id), p.created_at
    from public.profiles p
    left join public.user_roles ur on ur.user_id = p.id
    where p.status <> 'deleted'
      and (
        (position('@' in v_q) > 0 and exists (
          select 1 from auth.users u where u.id = p.id and lower(u.email) = lower(v_q)))
        or (position('@' in v_q) = 0 and (
          p.handle::text ilike v_like || '%' or p.display_name ilike '%' || v_like || '%'))
      )
      and (p_after_ts is null
           or p.created_at < p_after_ts
           or (p.created_at = p_after_ts and p.id < p_after_id))
    order by p.created_at desc, p.id desc
    limit greatest(1, least(coalesce(p_limit, 16), 51));
end;
$$;

revoke execute on function public.admin_search_users(text, int, timestamptz, uuid) from public, anon;
grant execute on function public.admin_search_users(text, int, timestamptz, uuid) to authenticated;
