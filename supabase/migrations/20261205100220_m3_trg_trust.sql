-- M3: trust recompute triggers (spec data 10.3, AC-M3-08). In the same transaction as the
-- event: a deal completing (both parties), a review insert or delete (subject), and a
-- verification change (user). The upheld-scam trigger lives in m3_fn_scam_decide, after
-- scam_reports exists.
create or replace function public.trust_on_deal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.completed_at is not null and old.completed_at is null then
    perform public.compute_trust_score(new.seller_id);
    perform public.compute_trust_score(new.buyer_id);
  end if;
  return null;
end;
$$;

create or replace function public.trust_on_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.compute_trust_score(case when tg_op = 'DELETE' then old.subject_id else new.subject_id end);
  return null;
end;
$$;

create or replace function public.trust_on_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.verified is distinct from old.verified or new.locked is distinct from old.locked then
    perform public.compute_trust_score(new.user_id);
  end if;
  return null;
end;
$$;

revoke execute on function public.trust_on_deal() from public, anon, authenticated;
revoke execute on function public.trust_on_review() from public, anon, authenticated;
revoke execute on function public.trust_on_verification() from public, anon, authenticated;

create trigger trust_on_deal after update on public.deals
  for each row execute function public.trust_on_deal();
create trigger trust_on_review after insert or delete on public.reviews
  for each row execute function public.trust_on_review();
create trigger trust_on_verification after insert or update on public.verifications
  for each row execute function public.trust_on_verification();
