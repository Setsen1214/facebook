-- M2: sanction enforcement (AC-M2-29). A banned or suspended account already gets no
-- session (my_session_state, AC-M1-20a); these policies are the second line in the DB.
-- 1. Every client write on a Main table requires is_active(auth.uid()) (not banned,
--    deactivated or deleted and no sanction in force). Restrictive, so it combines with
--    the existing owner/verified policies. Security definer functions are unaffected.
-- 2. A banned user's profile is hidden from other users (content already is, through
--    can_see_user -> is_banned). Owner and staff still see it.
do $$
declare
  t text;
begin
  foreach t in array array['posts', 'post_images', 'comments', 'likes', 'follows', 'blocks',
    'mutes', 'businesses', 'business_products', 'messages', 'reports', 'notifications']
  loop
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated
         with check (public.is_active(auth.uid()))', t || '_insert_active', t);
    execute format(
      'create policy %I on public.%I as restrictive for update to authenticated
         using (public.is_active(auth.uid())) with check (public.is_active(auth.uid()))',
      t || '_update_active', t);
    execute format(
      'create policy %I on public.%I as restrictive for delete to authenticated
         using (public.is_active(auth.uid()))', t || '_delete_active', t);
  end loop;
end;
$$;

create policy profiles_select_not_banned
  on public.profiles
  as restrictive
  for select
  to authenticated
  using (id = auth.uid() or public.is_staff() or not public.is_banned(id));
