-- Review fix L12: teen comments whose author has left the teen space (promoted to Main or
-- deleted) are hidden from teens. teen_in_space(uid) answers only for a teen-space caller,
-- so it is no probe for adults. Staff still see everything.
create or replace function public.teen_in_space(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.my_space() = 'teen'
    and exists (select 1 from public.profiles p where p.id = p_uid and p.space = 'teen' and p.status <> 'deleted');
$$;

revoke execute on function public.teen_in_space(uuid) from public, anon;
grant execute on function public.teen_in_space(uuid) to authenticated, service_role;

alter policy teen_comments_select on public.teen_comments
  using (public.is_staff() or (public.teen_can_view_post(post_id) and public.teen_in_space(author_id)
         and (author_id = auth.uid() or (status = 'visible' and not public.teen_blocked_between(auth.uid(), author_id)))));
