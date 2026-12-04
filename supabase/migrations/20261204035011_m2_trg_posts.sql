-- M2: posts triggers (spec data 10.6, AC-M2-04, AC-M2-08, AC-M2-09).
-- Guard: a client may change body only on a visible post within 15 minutes (sets
-- edited_at), and status only to 'removed' (soft delete). Staff status changes go through
-- moderate_content(), which sets app.moderation; service-role jobs are not users.
create or replace function public.posts_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'authenticated'
     or current_setting('app.moderation', true) = 'on' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.repost_of is not null and not exists (
      select 1 from public.posts o where o.id = new.repost_of and o.status = 'visible'
    ) then
      raise exception 'posts: repost target unavailable' using errcode = '23514';
    end if;
    return new;
  end if;
  if new.status is distinct from old.status and new.status <> 'removed' then
    raise exception 'posts: status change not allowed' using errcode = '42501';
  end if;
  if new.body is distinct from old.body then
    if old.status <> 'visible' or old.created_at < now() - interval '15 minutes' then
      raise exception 'posts: edit window closed' using errcode = '42501';
    end if;
    new.edited_at := now();
  end if;
  return new;
end;
$$;

create trigger posts_guard
  before insert or update on public.posts
  for each row execute function public.posts_guard();

-- Hashtag extraction on create and body edit (same rule as src/lib/hashtags.ts).
create or replace function public.posts_extract_hashtags()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.post_hashtags where post_id = new.id;
  insert into public.hashtags (tag)
  select distinct lower(m[1]) from regexp_matches(new.body, '#([[:alnum:]_]+)', 'g') as m
  where char_length(m[1]) <= 30
  on conflict (tag) do nothing;
  insert into public.post_hashtags (post_id, tag_id)
  select distinct new.id, h.id
  from regexp_matches(new.body, '#([[:alnum:]_]+)', 'g') as m
  join public.hashtags h on h.tag = lower(m[1])::extensions.citext
  where char_length(m[1]) <= 30
  on conflict do nothing;
  return new;
end;
$$;

revoke execute on function public.posts_extract_hashtags() from public, anon, authenticated;

create trigger posts_extract_hashtags
  after insert or update of body on public.posts
  for each row execute function public.posts_extract_hashtags();

-- At most 4 images per post (AC-M2-04).
create or replace function public.post_images_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.post_images i where i.post_id = new.post_id) >= 4 then
    raise exception 'post_images: limit of 4 per post' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.post_images_limit() from public, anon, authenticated;

create trigger post_images_limit
  before insert on public.post_images
  for each row execute function public.post_images_limit();
