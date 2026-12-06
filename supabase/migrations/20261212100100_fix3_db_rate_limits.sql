-- Launch fix M3: rate limits enforced in the database, so direct PostgREST inserts by an
-- authenticated user are limited like the services (rate-limit.service.ts LIMITS).
-- The trigger keeps its own counter (scope prefix `db_`), with the same window and max as
-- the service. A request through the service is counted once by each and both agree;
-- a direct insert is counted only here. Service-role and seed inserts are not limited.
-- Over the limit: SQLSTATE PT429, which PostgREST returns as HTTP 429.
create or replace function public.enforce_insert_rate_limit()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_scope text := tg_argv[0];
  v_window integer := tg_argv[1]::integer;
  v_max integer := tg_argv[2]::integer;
  v_result jsonb;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'authenticated' or auth.uid() is null then
    return new;
  end if;
  if tg_table_name = 'messages' and public.my_space() = 'teen' then
    v_scope := 'teen_message';
    v_window := 60;
    v_max := 20;
  end if;
  v_result := public.check_rate_limit('db_' || v_scope, auth.uid()::text, v_window, v_max);
  if not coalesce((v_result ->> 'allowed')::boolean, false) then
    raise exception 'rate_limited'
      using errcode = 'PT429', detail = v_scope,
            hint = 'retry_after_sec=' || coalesce(v_result ->> 'retry_after_sec', '60');
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_insert_rate_limit() from public, anon, authenticated;

-- scope, window seconds, max: keep equal to LIMITS (tests/unit/lib/db-rate-limits.test.ts).
create trigger trg_rate_limit_posts before insert on public.posts
  for each row execute function public.enforce_insert_rate_limit('post', '3600', '20');
create trigger trg_rate_limit_comments before insert on public.comments
  for each row execute function public.enforce_insert_rate_limit('comment', '3600', '60');
create trigger trg_rate_limit_messages before insert on public.messages
  for each row execute function public.enforce_insert_rate_limit('message', '60', '30');
create trigger trg_rate_limit_reports before insert on public.reports
  for each row execute function public.enforce_insert_rate_limit('report', '3600', '10');
create trigger trg_rate_limit_listings before insert on public.listings
  for each row execute function public.enforce_insert_rate_limit('listing', '86400', '20');
create trigger trg_rate_limit_context_notes before insert on public.context_notes
  for each row execute function public.enforce_insert_rate_limit('note', '86400', '10');
create trigger trg_rate_limit_note_ratings before insert on public.note_ratings
  for each row execute function public.enforce_insert_rate_limit('note_rate', '3600', '60');
create trigger trg_rate_limit_teen_posts before insert on public.teen_posts
  for each row execute function public.enforce_insert_rate_limit('teen_post', '3600', '10');
create trigger trg_rate_limit_teen_comments before insert on public.teen_comments
  for each row execute function public.enforce_insert_rate_limit('teen_comment', '3600', '30');
create trigger trg_rate_limit_teen_groups before insert on public.teen_groups
  for each row execute function public.enforce_insert_rate_limit('teen_group', '86400', '3');
