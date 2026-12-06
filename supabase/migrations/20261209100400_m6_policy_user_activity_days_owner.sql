-- M6 (orchestrator decision 1, PDPL right of access): a signed-in user may read only their
-- own user_activity_days rows, so the personal data export can include them. No insert,
-- update or delete for clients: rows are still written only by touch_activity().
grant select on table public.user_activity_days to authenticated;

create policy user_activity_days_select_own on public.user_activity_days for select to authenticated
  using (user_id = auth.uid());
