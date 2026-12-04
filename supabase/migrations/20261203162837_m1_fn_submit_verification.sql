-- M1: submit_verification (AC-M1-30, AC-M1-32). The owner turns their draft request into a
-- submitted one after uploading both images. Paths must sit in the request's own folder
-- and the objects must exist in id-docs. Rate limits (5 per day) are applied by the app.
create or replace function public.submit_verification(p_request uuid, p_front text, p_selfie text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_prefix text := auth.uid()::text || '/' || p_request::text || '/';
begin
  if not exists (
    select 1 from public.verification_requests r
    where r.id = p_request and r.user_id = auth.uid()
      and r.status = 'pending' and r.submitted_at is null
  ) then
    raise exception 'submit_verification: no draft request' using errcode = 'P0002';
  end if;
  if p_front is null or p_selfie is null
     or p_front !~ ('^' || v_prefix || 'front-[0-9a-f]{8}\.(jpg|png|webp)$')
     or p_selfie !~ ('^' || v_prefix || 'selfie-[0-9a-f]{8}\.(jpg|png|webp)$') then
    raise exception 'submit_verification: bad path' using errcode = '22023';
  end if;
  if (select count(*) from storage.objects o
      where o.bucket_id = 'id-docs' and o.name in (p_front, p_selfie)) <> 2 then
    raise exception 'submit_verification: images missing' using errcode = '22023';
  end if;
  update public.verification_requests
    set front_path = p_front, selfie_path = p_selfie, submitted_at = now()
    where id = p_request;
end;
$$;

revoke execute on function public.submit_verification(uuid, text, text) from public, anon;
grant execute on function public.submit_verification(uuid, text, text) to authenticated;
