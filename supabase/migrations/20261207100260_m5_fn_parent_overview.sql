-- M5: parent_overview(teen) (spec features M5 parent dashboard, AC-M5-14, orchestrator
-- rule "parent scope"). The only way a linked parent sees teen names: the teen's display
-- name, accepted friends (id, display name), groups (id, name, kind, status) and settings.
-- Never posts, comments, media or messages.
create or replace function public.parent_overview(p_teen uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_parent_of(auth.uid(), p_teen) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'teen_id', t.user_id,
      'display_name', t.display_name,
      'approved', t.approved_at is not null,
      'friends', coalesce((
        select jsonb_agg(jsonb_build_object('user_id', o.user_id, 'display_name', o.display_name)
                         order by o.display_name)
        from public.teen_friendships f
        join public.teen_profiles o
          on o.user_id = case when f.user_lo = p_teen then f.user_hi else f.user_lo end
        where p_teen in (f.user_lo, f.user_hi) and f.status = 'accepted'), '[]'::jsonb),
      'groups', coalesce((
        select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'kind', g.kind, 'status', g.status)
                         order by g.name)
        from public.teen_group_members m join public.teen_groups g on g.id = m.group_id
        where m.user_id = p_teen), '[]'::jsonb),
      'settings', (
        select jsonb_build_object('friend_requests_allowed', s.friend_requests_allowed,
          'group_join_allowed', s.group_join_allowed, 'dm_allowed', s.dm_allowed)
        from public.teen_settings s where s.teen_id = p_teen)
    )
    from public.teen_profiles t where t.user_id = p_teen
  );
end;
$$;

revoke execute on function public.parent_overview(uuid) from public, anon;
grant execute on function public.parent_overview(uuid) to authenticated;
