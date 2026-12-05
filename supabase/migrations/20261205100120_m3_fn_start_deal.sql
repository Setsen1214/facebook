-- M3: start_deal(listing) (spec data 5 and 10.5, AC-M3-04, AC-M3-05). The buyer is a
-- verified, active Main user, not the seller, with an existing conversation with the
-- seller and no block. The listing is active. Returns the existing or new deal id and
-- notifies the seller once. Errors: not_allowed, not_verified, no_conversation.
create or replace function public.start_deal(p_listing uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_seller uuid;
  v_conv uuid;
  v_id uuid;
begin
  select l.seller_id into v_seller from public.listings l
    where l.id = p_listing and l.status = 'active';
  if v_me is null or v_seller is null or v_seller = v_me or coalesce(public.my_space(), '') <> 'main'
     or not public.is_active(v_me) or public.is_blocked_between(v_me, v_seller) then
    raise exception 'start_deal: not_allowed' using errcode = '42501';
  end if;
  if not public.is_verified(v_me) then
    raise exception 'start_deal: not_verified' using errcode = '42501';
  end if;
  select c.id into v_conv from public.conversations c
    where c.user_lo = least(v_me, v_seller) and c.user_hi = greatest(v_me, v_seller) and c.kind = 'main';
  if v_conv is null then
    raise exception 'start_deal: no_conversation' using errcode = '42501';
  end if;

  insert into public.deals (listing_id, seller_id, buyer_id, conversation_id)
  values (p_listing, v_seller, v_me, v_conv)
  on conflict (listing_id, buyer_id) do nothing
  returning id into v_id;
  if v_id is not null then
    perform public.notify(v_seller, 'deal', v_me, 'deal', v_id);
    return v_id;
  end if;
  select d.id into v_id from public.deals d where d.listing_id = p_listing and d.buyer_id = v_me;
  return v_id;
end;
$$;

revoke execute on function public.start_deal(uuid) from public, anon;
grant execute on function public.start_deal(uuid) to authenticated;
