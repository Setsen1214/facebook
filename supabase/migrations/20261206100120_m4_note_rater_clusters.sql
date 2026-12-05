-- M4: note_rater_clusters (spec data 6 and 10.4, AC-M4-08, AC-M4-09). One row per
-- clustered rater (5 or more ratings in the last 90 days), written only by the daily
-- cron service through replace_note_clusters() (service role). No client access.
create table public.note_rater_clusters (
  rater_id uuid primary key,
  cluster smallint not null check (cluster in (0, 1)),
  ratings_count int not null check (ratings_count >= 5),
  computed_at timestamptz not null default now()
);

alter table public.note_rater_clusters enable row level security;
alter table public.note_rater_clusters force row level security;

revoke all on table public.note_rater_clusters from public, anon, authenticated;

-- Replaces every cluster row in one transaction. p_rows: [{rater_id, cluster, ratings_count}].
create or replace function public.replace_note_clusters(p_rows jsonb)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  delete from public.note_rater_clusters where true;
  insert into public.note_rater_clusters (rater_id, cluster, ratings_count, computed_at)
  select (r ->> 'rater_id')::uuid, (r ->> 'cluster')::smallint, (r ->> 'ratings_count')::int, now()
  from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke execute on function public.replace_note_clusters(jsonb) from public, anon, authenticated;
grant execute on function public.replace_note_clusters(jsonb) to service_role;

-- Ratings of notes from the last 90 days, for the clustering job (service role).
create or replace function public.note_ratings_recent()
returns table (rater_id uuid, note_id uuid, helpful boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.rater_id, r.note_id, r.helpful
  from public.note_ratings r
  join public.context_notes n on n.id = r.note_id
  where n.created_at >= now() - interval '90 days'
  order by r.rater_id, r.note_id;
$$;

revoke execute on function public.note_ratings_recent() from public, anon, authenticated;
grant execute on function public.note_ratings_recent() to service_role;
