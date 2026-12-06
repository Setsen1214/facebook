-- M5: reports_prepare v3 (spec data 10.6, AC-M5-13). Same as the M4 v2, plus: a report
-- filed by a teen-space account is urgent, and teen posts and groups are snapshotted.
create or replace function public.reports_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conv uuid;
begin
  new.status := 'open';
  new.priority := case
    when new.reason = 'minor_safety' or new.target_type in ('teen_post', 'teen_group')
      or exists (select 1 from public.profiles r where r.id = new.reporter_id and r.space = 'teen')
      or (new.target_type = 'profile'
          and exists (select 1 from public.profiles p where p.id = new.target_id and p.space = 'teen'))
      then 'urgent'
    else 'normal' end;
  if new.target_type = 'message' then
    select m.conversation_id into v_conv from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where m.id = new.target_id and new.reporter_id in (c.user_lo, c.user_hi);
    if v_conv is null then
      raise exception 'reports: not a participant' using errcode = '42501';
    end if;
    new.snapshot := (select jsonb_agg(to_jsonb(x) order by x.created_at) from (
      select m.id, m.sender_id, m.body, m.image_path, m.created_at from public.messages m
      where m.conversation_id = v_conv order by m.created_at desc limit 20) x);
  elsif new.target_type = 'post' then
    new.snapshot := (select jsonb_build_object('author_id', p.author_id, 'body', p.body, 'kind', p.kind)
                     from public.posts p where p.id = new.target_id);
  elsif new.target_type = 'comment' then
    new.snapshot := (select jsonb_build_object('author_id', c.author_id, 'body', c.body, 'post_id', c.post_id)
                     from public.comments c where c.id = new.target_id);
  elsif new.target_type = 'article' then
    new.snapshot := (select jsonb_build_object('author_id', a.author_id, 'outlet_id', a.outlet_id,
                       'title', a.title, 'body', a.body, 'updated_at', a.updated_at)
                     from public.articles a where a.id = new.target_id);
  elsif new.target_type = 'note' then
    new.snapshot := (select jsonb_build_object('author_id', n.author_id, 'article_id', n.article_id, 'body', n.body)
                     from public.context_notes n where n.id = new.target_id);
  elsif new.target_type = 'teen_post' then
    new.snapshot := (select jsonb_build_object('author_id', t.author_id, 'group_id', t.group_id,
                       'kind', t.kind, 'body', t.body, 'status', t.status)
                     from public.teen_posts t where t.id = new.target_id);
  elsif new.target_type = 'teen_group' then
    new.snapshot := (select jsonb_build_object('created_by', g.created_by, 'name', g.name,
                       'description', g.description, 'status', g.status)
                     from public.teen_groups g where g.id = new.target_id);
  end if;
  return new;
end;
$$;

revoke execute on function public.reports_prepare() from public, anon, authenticated;
