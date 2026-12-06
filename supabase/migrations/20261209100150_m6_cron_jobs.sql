-- M6: pg_cron jobs (spec 6.2). refresh_metrics() hourly at minute 10 (yesterday and today).
-- purge_metadata() runs from the Vercel cron route, not here.
select cron.schedule('refresh-metrics', '10 * * * *', 'select public.refresh_metrics()');
