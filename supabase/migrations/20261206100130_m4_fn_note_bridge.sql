-- M4: note_bridge_status(note_id) (spec data 10.4, AC-M4-07). Counts ratings of clustered
-- raters (note_rater_clusters, 5+ ratings) per cluster. 'shown' when each cluster has at
-- least 3 helpful ratings and at least 60% helpful; 'hidden' when the note has 10 or
-- more ratings and is not shown; otherwise 'needs_more' (authors cannot rate their own
-- notes). The context_notes select policy is defined here, after the function.
create or replace function public.note_bridge_status(p_note uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with per_cluster as (
    select c.cluster,
           count(*) filter (where r.helpful) as helpful,
           count(*) as total
    from public.note_ratings r
    join public.note_rater_clusters c on c.rater_id = r.rater_id and c.ratings_count >= 5
    where r.note_id = p_note
    group by c.cluster
  ),
  s as (
    select
      coalesce(max(helpful) filter (where cluster = 0), 0) as h0,
      coalesce(max(total) filter (where cluster = 0), 0) as t0,
      coalesce(max(helpful) filter (where cluster = 1), 0) as h1,
      coalesce(max(total) filter (where cluster = 1), 0) as t1
    from per_cluster
  )
  select case
    when s.h0 >= 3 and s.h1 >= 3 and s.h0 >= 0.6 * s.t0 and s.h1 >= 0.6 * s.t1 then 'shown'
    when (select count(*) from public.note_ratings r where r.note_id = p_note) >= 10 then 'hidden'
    else 'needs_more'
  end
  from s;
$$;

revoke execute on function public.note_bridge_status(uuid) from public, anon;
grant execute on function public.note_bridge_status(uuid) to authenticated, service_role;

create policy context_notes_select_visible on public.context_notes for select to authenticated
  using (
    author_id = auth.uid()
    or public.is_staff()
    or (
      status = 'visible'
      and exists (select 1 from public.articles a where a.id = article_id)
      and (public.note_bridge_status(id) = 'shown' or public.is_verified(auth.uid()))
    )
  );
