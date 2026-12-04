-- M2: notification triggers (spec data 4, AC-M2-17): follow, like, comment, reply,
-- repost, mention (@handle of a Main user in a new post) and message.
create or replace function public.notify_social()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if tg_table_name = 'follows' then
    perform public.notify(new.followee_id, 'follow', new.follower_id, 'profile', new.follower_id);
  elsif tg_table_name = 'likes' then
    if new.target_type = 'post' then
      select p.author_id into v_owner from public.posts p where p.id = new.target_id;
    else
      select c.author_id into v_owner from public.comments c where c.id = new.target_id;
    end if;
    perform public.notify(v_owner, 'like', new.user_id, new.target_type, new.target_id);
  elsif tg_table_name = 'comments' then
    if new.parent_id is null then
      select p.author_id into v_owner from public.posts p where p.id = new.post_id;
      perform public.notify(v_owner, 'comment', new.author_id, 'post', new.post_id);
    else
      select c.author_id into v_owner from public.comments c where c.id = new.parent_id;
      perform public.notify(v_owner, 'reply', new.author_id, 'comment', new.parent_id);
    end if;
  elsif tg_table_name = 'messages' then
    select case when c.user_lo = new.sender_id then c.user_hi else c.user_lo end
      into v_owner from public.conversations c where c.id = new.conversation_id;
    perform public.notify(v_owner, 'message', new.sender_id, 'conversation', new.conversation_id);
  end if;
  return null;
end;
$$;

create or replace function public.notify_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  if new.repost_of is not null then
    perform public.notify(
      (select p.author_id from public.posts p where p.id = new.repost_of),
      'repost', new.author_id, 'post', new.id);
  end if;
  for v_uid in
    select distinct pr.id
    from regexp_matches(new.body, '@([A-Za-z0-9_.-]{3,30})', 'g') as m
    join public.profiles pr on pr.handle = m[1]::extensions.citext
    where pr.space = 'main' and pr.status = 'active'
    limit 10
  loop
    perform public.notify(v_uid, 'mention', new.author_id, 'post', new.id);
  end loop;
  return null;
end;
$$;

revoke execute on function public.notify_social() from public, anon, authenticated;
revoke execute on function public.notify_post() from public, anon, authenticated;

create trigger follows_notify after insert on public.follows
  for each row execute function public.notify_social();
create trigger likes_notify after insert on public.likes
  for each row execute function public.notify_social();
create trigger comments_notify after insert on public.comments
  for each row execute function public.notify_social();
create trigger messages_notify after insert on public.messages
  for each row execute function public.notify_social();
create trigger posts_notify after insert on public.posts
  for each row execute function public.notify_post();
