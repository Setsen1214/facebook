-- Review fix L1 (part 2): helpers that take any uuid and are only needed inside definer
-- functions lose EXECUTE for authenticated. Policies that called is_teen_approved or
-- is_teen_account directly now use caller-bound wrappers: my_teen_approved() (the caller
-- only) and teen_can_block(blocked) (answers only for a teen-space caller).
create or replace function public.my_teen_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_teen_approved(auth.uid());
$$;

revoke execute on function public.my_teen_approved() from public, anon;
grant execute on function public.my_teen_approved() to authenticated, service_role;

create or replace function public.teen_can_block(p_blocked uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.my_space() = 'teen' and public.is_teen_account(p_blocked);
$$;

revoke execute on function public.teen_can_block(uuid) from public, anon;
grant execute on function public.teen_can_block(uuid) to authenticated, service_role;

alter policy teen_blocks_insert_own on public.teen_blocks
  with check (public.teen_enabled() and blocker_id = auth.uid() and public.my_space() = 'teen'
              and public.teen_can_block(blocked_id));

alter policy teen_groups_select on public.teen_groups
  using (public.is_staff() or (public.teen_enabled() and public.my_space() = 'teen' and public.my_teen_approved()
         and (status = 'active' or created_by = auth.uid())));

alter policy teen_groups_insert_approved on public.teen_groups
  with check (public.teen_enabled() and created_by = auth.uid() and public.my_space() = 'teen' and public.my_teen_approved());

alter policy teen_group_members_insert_self on public.teen_group_members
  with check (public.teen_enabled() and user_id = auth.uid() and public.my_space() = 'teen' and public.my_teen_approved()
              and public.teen_group_active(group_id)
              and coalesce((select s.group_join_allowed from public.teen_settings s where s.teen_id = auth.uid()), false));

alter policy teen_posts_insert_approved on public.teen_posts
  with check (public.teen_enabled() and author_id = auth.uid() and public.my_space() = 'teen' and public.my_teen_approved()
              and (group_id is null or (public.is_teen_group_member(auth.uid(), group_id) and public.teen_group_active(group_id))));

alter policy teen_comments_insert_approved on public.teen_comments
  with check (public.teen_enabled() and author_id = auth.uid() and public.my_space() = 'teen' and public.my_teen_approved()
              and public.teen_can_view_post(post_id)
              and exists (select 1 from public.teen_posts p where p.id = teen_comments.post_id and p.status = 'visible'));

revoke execute on function public.teen_can_see(uuid, uuid) from authenticated;
revoke execute on function public.teen_are_friends(uuid, uuid) from authenticated;
revoke execute on function public.is_teen_account(uuid) from authenticated;
revoke execute on function public.is_teen_approved(uuid) from authenticated;
