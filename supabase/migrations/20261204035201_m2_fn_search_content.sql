-- M2: post and business search (AC-M2-05, AC-M2-13). Security invoker, see m2_fn_search.
-- A query starting with '#' matches the hashtag exactly; otherwise substring or trigram.
create or replace function public.search_posts(
  p_q text, p_kind text default null, p_limit int default 15,
  p_ts timestamptz default null, p_id uuid default null
)
returns setof public.posts
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with q as (select public.search_query(p_q) as v)
  select p.* from public.posts p, q
  where p.status = 'visible'
    and (p_kind is null or p.kind = p_kind)
    and case when left(q.v, 1) = '#' then exists (
          select 1 from public.post_hashtags ph join public.hashtags h on h.id = ph.tag_id
          where ph.post_id = p.id and h.tag = substr(q.v, 2)::extensions.citext)
        else (p.body ilike public.search_like(q.v) or q.v <% p.body) end
    and (p_ts is null or (p.created_at, p.id) < (p_ts, p_id))
  order by p.created_at desc, p.id desc
  limit least(greatest(coalesce(p_limit, 15), 1), 51);
$$;

create or replace function public.search_businesses(
  p_q text, p_limit int default 15, p_ts timestamptz default null, p_id uuid default null
)
returns setof public.businesses
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with q as (select public.search_query(p_q) as v)
  select b.* from public.businesses b, q
  where b.status = 'visible'
    and (b.name ilike public.search_like(q.v) or q.v <% b.name)
    and (p_ts is null or (b.created_at, b.id) < (p_ts, p_id))
  order by b.created_at desc, b.id desc
  limit least(greatest(coalesce(p_limit, 15), 1), 51);
$$;

revoke execute on function public.search_posts(text, text, int, timestamptz, uuid) from public, anon;
grant execute on function public.search_posts(text, text, int, timestamptz, uuid) to authenticated;
revoke execute on function public.search_businesses(text, int, timestamptz, uuid) from public, anon;
grant execute on function public.search_businesses(text, int, timestamptz, uuid) to authenticated;
