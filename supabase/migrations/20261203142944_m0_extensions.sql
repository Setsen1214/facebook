-- M0: extensions used across the schema.
-- pg_trgm: fuzzy search (M2). citext: case-insensitive handles and emails.
-- pgcrypto: gen_random_bytes / digest. pg_cron: retention and purge jobs.
create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;
