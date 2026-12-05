-- M4: publish_article (spec features M4 publishArticle, AC-M4-02, AC-M4-03). Only a writer
-- of an approved outlet (is_outlet_writer: member, active, verified). The article and
-- its 1-10 sources ({label, url}, http/https only) are written in one transaction, so a
-- published article always has at least one source.
create or replace function public.publish_article(
  p_outlet uuid, p_title text, p_body text, p_author_name text, p_sources jsonb
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_n int := case when jsonb_typeof(p_sources) = 'array' then jsonb_array_length(p_sources) else 0 end;
begin
  if not public.is_outlet_writer(p_outlet) then
    raise exception 'publish_article: not_allowed' using errcode = '42501';
  end if;
  if v_n < 1 or v_n > 10 or exists (
    select 1 from jsonb_array_elements(p_sources) s
    where jsonb_typeof(s) <> 'object'
       or coalesce(s ->> 'url', '') !~* '^https?://[^[:space:]/?#]+[^[:space:]]*$'
       or char_length(btrim(coalesce(s ->> 'label', ''))) = 0
  ) then
    raise exception 'publish_article: sources required' using errcode = '22023';
  end if;

  insert into public.articles (outlet_id, author_id, author_name, title, body)
  values (p_outlet, auth.uid(), btrim(p_author_name), btrim(p_title), btrim(p_body))
  returning id into v_id;
  insert into public.article_sources (article_id, label, url, position)
  select v_id, btrim(s.value ->> 'label'), btrim(s.value ->> 'url'), (s.ordinality - 1)::smallint
  from jsonb_array_elements(p_sources) with ordinality as s(value, ordinality);
  return v_id;
end;
$$;

revoke execute on function public.publish_article(uuid, text, text, text, jsonb) from public, anon;
grant execute on function public.publish_article(uuid, text, text, text, jsonb) to authenticated;
