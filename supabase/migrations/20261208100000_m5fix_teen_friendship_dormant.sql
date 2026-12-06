-- M5 follow-up: dormant cross-space friendships (child safety, orchestrator rule). When one
-- side of an accepted teen friendship is promoted to Main and the other is still a teen,
-- the row becomes 'dormant': teen_are_friends() is false (no teen visibility, no DM), and
-- only staff can read the row, so it is in neither friends list nor the parent dashboard.
-- promote_teens() v2 turns it into mutual follows when the younger user is promoted.
alter table public.teen_friendships drop constraint teen_friendships_status_check;
alter table public.teen_friendships add constraint teen_friendships_status_check
  check (status in ('pending', 'accepted', 'declined', 'removed', 'dormant'));

-- Existing cross-space accepted rows (promoted before this migration) go dormant.
update public.teen_friendships f set status = 'dormant', updated_at = now()
  where f.status = 'accepted'
    and (select count(*) from public.profiles p where p.id in (f.user_lo, f.user_hi) and p.space = 'teen') = 1;

drop policy teen_friendships_select on public.teen_friendships;

create policy teen_friendships_select on public.teen_friendships for select to authenticated
  using (
    public.is_staff()
    or (status <> 'dormant' and (
          (public.teen_enabled() and public.my_space() = 'teen' and auth.uid() in (user_lo, user_hi))
          or public.is_parent_of(auth.uid(), user_lo)
          or public.is_parent_of(auth.uid(), user_hi)))
  );
