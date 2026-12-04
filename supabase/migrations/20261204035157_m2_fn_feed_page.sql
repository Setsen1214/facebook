-- M2: feed_page (spec data 1, AC-M2-10, AC-M2-11, AC-M2-16). Security invoker, so the
-- posts policy applies (blocks, bans, teen isolation). Tier 0 = own posts and followed
-- authors, tier 1 = everyone else; each tier newest first, then id. No like or comment
-- count takes part in the order. Muted authors are skipped. Keyset cursor
-- (tier, created_at, id); the page size is clamped to 1-51 (the API asks for limit + 1).
create or replace function public.feed_page(
  p_limit int default 15,
  p_tier int default null,
  p_ts timestamptz default null,
  p_id uuid default null
)
returns table (
  id uuid, author_id uuid, business_id uuid, kind text, body text, repost_of uuid,
  like_count int, comment_count int, edited_at timestamptz, created_at timestamptz, tier int
)
language sql
stable
security invoker
set search_path = ''
as $$
  with base as (
    select p.id, p.author_id, p.business_id, p.kind, p.body, p.repost_of,
           p.like_count, p.comment_count, p.edited_at, p.created_at,
           case when p.author_id = auth.uid() or exists (
                  select 1 from public.follows f
                  where f.follower_id = auth.uid() and f.followee_id = p.author_id)
                then 0 else 1 end as tier
    from public.posts p
    where p.status = 'visible'
      and not exists (select 1 from public.mutes m
                      where m.muter_id = auth.uid() and m.muted_id = p.author_id)
  )
  select b.* from base b
  where p_ts is null
     or b.tier > p_tier
     or (b.tier = p_tier and (b.created_at, b.id) < (p_ts, p_id))
  order by b.tier, b.created_at desc, b.id desc
  limit least(greatest(coalesce(p_limit, 15), 1), 51);
$$;

revoke execute on function public.feed_page(int, int, timestamptz, uuid) from public, anon;
grant execute on function public.feed_page(int, int, timestamptz, uuid) to authenticated;
