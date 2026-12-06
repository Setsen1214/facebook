-- M5: daily jobs (spec overview "Cron", AC-M5-17). promote_teens() at 00:05 Asia/Ulaanbaatar
-- (16:05 UTC; pg_cron runs in UTC). purge_teen_archives() drops teen conversations whose
-- two users are both in Main and that had no message for 30 days (read-only archive).
create or replace function public.purge_teen_archives()
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  with gone as (
    delete from public.conversations c
    where c.kind = 'teen'
      and coalesce(c.last_message_at, c.created_at) < now() - interval '30 days'
      and (select count(*) from public.profiles p where p.id in (c.user_lo, c.user_hi) and p.space = 'main') = 2
    returning 1
  )
  select count(*)::integer from gone;
$$;

revoke execute on function public.purge_teen_archives() from public, anon, authenticated;
grant execute on function public.purge_teen_archives() to service_role;

select cron.schedule('promote-teens', '5 16 * * *', 'select public.promote_teens()');
select cron.schedule('purge-teen-archives', '20 16 * * *', 'select public.purge_teen_archives()');
