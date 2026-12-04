-- M2: trigram indexes for search (spec data 4 search_index helpers, AC-M2-13).
create index profiles_display_name_trgm
  on public.profiles using gin (display_name extensions.gin_trgm_ops);
create index profiles_handle_trgm
  on public.profiles using gin ((handle::text) extensions.gin_trgm_ops);
create index posts_body_trgm
  on public.posts using gin (body extensions.gin_trgm_ops) where status = 'visible';
create index businesses_name_trgm
  on public.businesses using gin (name extensions.gin_trgm_ops) where status = 'visible';
