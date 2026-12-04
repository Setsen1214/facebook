-- M2: comment reply depth and counters (spec data 10.6, AC-M2-06, AC-M2-07).
-- Counters are recounted from rows, so they always equal the row count.
create or replace function public.comments_reply_depth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.comments c
    where c.id = new.parent_id and c.post_id = new.post_id and c.parent_id is null
      and c.status = 'visible' and not public.is_blocked_between(new.author_id, c.author_id)
  ) then
    raise exception 'comments: only one reply level' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.comments_reply_depth() from public, anon, authenticated;

create trigger comments_reply_depth
  before insert on public.comments
  for each row execute function public.comments_reply_depth();

create or replace function public.comments_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post uuid := coalesce(new.post_id, old.post_id);
begin
  update public.posts p
    set comment_count = (select count(*) from public.comments c
                         where c.post_id = v_post and c.status = 'visible')
    where p.id = v_post;
  return null;
end;
$$;

revoke execute on function public.comments_count() from public, anon, authenticated;

create trigger comments_count
  after insert or delete or update of status on public.comments
  for each row execute function public.comments_count();

create or replace function public.likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type text := coalesce(new.target_type, old.target_type);
  v_id uuid := coalesce(new.target_id, old.target_id);
  v_n int;
begin
  select count(*) into v_n from public.likes l where l.target_type = v_type and l.target_id = v_id;
  if v_type = 'post' then
    update public.posts set like_count = v_n where id = v_id;
  else
    update public.comments set like_count = v_n where id = v_id;
  end if;
  return null;
end;
$$;

revoke execute on function public.likes_count() from public, anon, authenticated;

create trigger likes_count
  after insert or delete on public.likes
  for each row execute function public.likes_count();
