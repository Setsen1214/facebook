-- M3: trust score (spec data 10.3, AC-M3-07). trust_breakdown() is the pure formula,
-- mirrored by src/lib/trust-explain.ts (fixtures compared in tests/rls/trust-fixtures):
--   base 50; verified +10; completed deals +2 each (cap +20); reviews received, 3 or
--   more, (average - 3) x 5 rounded to 0.1 (-10..+10); account age 90 days or more +5;
--   upheld scam reports against the user -20 each (cap -60). Open or rejected appeals
--   change nothing (an accepted response dismisses the report). Clamped 0-100, rounded.
create or replace function public.trust_breakdown(
  p_verified boolean, p_deals int, p_reviews int, p_star_sum int, p_old boolean, p_scams int
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_avg numeric := case when p_reviews > 0 then p_star_sum::numeric / p_reviews else 0 end;
  v_rev numeric := case when p_reviews >= 3 then greatest(-10, least(10, round((v_avg - 3) * 5, 1))) else 0 end;
  v_ver int := case when p_verified then 10 else 0 end;
  v_dea int := least(20, p_deals * 2);
  v_age int := case when p_old then 5 else 0 end;
  v_sca int := greatest(-60, -20 * p_scams);
begin
  return jsonb_build_object(
    'score', greatest(0, least(100, round(50 + v_ver + v_dea + v_rev + v_age + v_sca)))::int,
    'parts', jsonb_build_array(
      jsonb_build_object('key', 'verified', 'points', v_ver),
      jsonb_build_object('key', 'deals', 'points', v_dea, 'count', p_deals),
      jsonb_build_object('key', 'reviews', 'points', v_rev, 'count', p_reviews, 'average', round(v_avg, 2)),
      jsonb_build_object('key', 'account_age', 'points', v_age),
      jsonb_build_object('key', 'scam', 'points', v_sca, 'count', p_scams)));
end;
$$;

revoke execute on function public.trust_breakdown(boolean, int, int, int, boolean, int) from public, anon;
grant execute on function public.trust_breakdown(boolean, int, int, int, boolean, int)
  to authenticated, service_role;

-- compute_trust_score(uid): gathers the inputs, upserts trust_scores, returns {score, parts}.
-- The scam part reads scam_reports, created in a later migration (dynamic, late bound).
create or replace function public.compute_trust_score(p_uid uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_deals int;
  v_reviews int;
  v_sum int;
  v_old boolean;
  v_scams int := 0;
  v_out jsonb;
begin
  select count(*) into v_deals from public.deals d
    where d.completed_at is not null and p_uid in (d.seller_id, d.buyer_id);
  select count(*), coalesce(sum(r.stars), 0) into v_reviews, v_sum
    from public.reviews r where r.subject_id = p_uid;
  select p.created_at <= now() - interval '90 days' into v_old from public.profiles p where p.id = p_uid;
  if to_regclass('public.scam_reports') is not null then
    execute 'select count(*) from public.scam_reports s where s.subject_profile_id = $1 and s.status = ''upheld'''
      into v_scams using p_uid;
  end if;
  v_out := public.trust_breakdown(public.is_verified(p_uid), v_deals, v_reviews, v_sum, coalesce(v_old, false), v_scams);

  if exists (select 1 from public.profiles p where p.id = p_uid) then
    insert into public.trust_scores (user_id, score, breakdown, computed_at)
    values (p_uid, (v_out ->> 'score')::int, v_out -> 'parts', now())
    on conflict (user_id) do update
      set score = excluded.score, breakdown = excluded.breakdown, computed_at = excluded.computed_at;
  end if;
  return v_out;
end;
$$;

revoke execute on function public.compute_trust_score(uuid) from public, anon, authenticated;
grant execute on function public.compute_trust_score(uuid) to service_role;
