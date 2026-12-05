-- M4: edit_article (spec data 6 and 10.5, AC-M4-04). Every edit after publish goes
-- through here: a writer of the article's (approved) outlet, a correction summary of
-- 10-500 characters, and an article_corrections row with the SHA-256 of the text before
-- the edit. published_at never changes; updated_at does. Returns the correction id.
create or replace function public.edit_article(p_id uuid, p_title text, p_body text, p_summary text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  a public.articles%rowtype;
  v_id uuid;
begin
  select * into a from public.articles where id = p_id for update;
  if not found then
    raise exception 'edit_article: not found' using errcode = 'P0002';
  end if;
  if not public.is_outlet_writer(a.outlet_id) or a.status <> 'published' then
    raise exception 'edit_article: not_allowed' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_summary, ''))) not between 10 and 500 then
    raise exception 'edit_article: correction summary required' using errcode = '22023';
  end if;

  update public.articles
    set title = coalesce(nullif(btrim(p_title), ''), a.title),
        body = coalesce(nullif(btrim(p_body), ''), a.body),
        updated_at = now()
    where id = p_id;
  insert into public.article_corrections (article_id, editor_id, summary, before_hash)
  values (p_id, auth.uid(), btrim(p_summary),
    encode(sha256(convert_to(a.title || E'\n' || a.body, 'UTF8')), 'hex'))
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.edit_article(uuid, text, text, text) from public, anon;
grant execute on function public.edit_article(uuid, text, text, text) to authenticated;
