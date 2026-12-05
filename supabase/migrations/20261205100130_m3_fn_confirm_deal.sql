-- M3: confirm_deal(deal) (spec data 5, AC-M3-05). A party sets only their own
-- confirmation; a second call changes nothing. When both have confirmed, completed_at is
-- set and the counterparty is notified. A third user gets not_allowed. Returns the row.
create or replace function public.confirm_deal(p_deal uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  d public.deals%rowtype;
  v_other uuid;
begin
  select * into d from public.deals where id = p_deal for update;
  if not found or v_me is null or v_me not in (d.seller_id, d.buyer_id) or not public.is_active(v_me) then
    raise exception 'confirm_deal: not_allowed' using errcode = '42501';
  end if;
  v_other := case when v_me = d.seller_id then d.buyer_id else d.seller_id end;
  if (v_me = d.seller_id and d.seller_confirmed_at is not null)
     or (v_me = d.buyer_id and d.buyer_confirmed_at is not null) then
    return to_jsonb(d);
  end if;

  update public.deals
    set seller_confirmed_at = case when v_me = seller_id then now() else seller_confirmed_at end,
        buyer_confirmed_at = case when v_me = buyer_id then now() else buyer_confirmed_at end
    where id = p_deal
    returning * into d;
  if d.seller_confirmed_at is not null and d.buyer_confirmed_at is not null then
    update public.deals set completed_at = now() where id = p_deal returning * into d;
  end if;
  perform public.notify(v_other, 'deal', v_me, 'deal', p_deal);
  return to_jsonb(d);
end;
$$;

revoke execute on function public.confirm_deal(uuid) from public, anon;
grant execute on function public.confirm_deal(uuid) to authenticated;
