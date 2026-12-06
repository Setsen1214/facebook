-- Launch fix M6: the daily purge also clears `outlet-docs` (spec data 9: "Deleted at
-- decision"). Safety net for a failed delete at the decision and for abandoned uploads:
-- every certificate whose folder belongs to an outlet that is no longer pending, and every
-- file older than p_cutoff whose folder has no outlet at all (uploaded, never applied).
-- Certificates of pending applications stay. Service role only; the cron deletes the
-- listed paths through the Storage API.
create or replace function public.outlet_docs_due(p_cutoff timestamptz, p_limit integer default 200)
returns table (path text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.name::text
  from storage.objects o
  left join public.outlets t on t.id::text = split_part(o.name, '/', 1)
  where o.bucket_id = 'outlet-docs'
    and ((t.id is not null and t.status <> 'pending') or (t.id is null and o.created_at < p_cutoff))
  order by o.created_at
  limit greatest(least(coalesce(p_limit, 200), 1000), 1);
$$;

revoke execute on function public.outlet_docs_due(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.outlet_docs_due(timestamptz, integer) to service_role;
