-- M1 (orchestrator decision 3): user_sanctions gets a structured reason_code next to the
-- free-text reason. anonymize_user keeps the code of a kept sanction and drops only the
-- free text (reason becomes null), so a kept ban still says why without any PII.
-- Codes follow the report reasons (spec data 4) plus ban_evasion. Existing rows get
-- 'other'. reason stays required for live rows: it may be null only on tombstoned rows,
-- which are marked by anonymized_at.
alter table public.user_sanctions
  add column reason_code text not null default 'other'
    check (reason_code in (
      'spam', 'harassment', 'scam', 'impersonation', 'minor_safety', 'hate', 'ban_evasion', 'other'
    )),
  add column anonymized_at timestamptz;

alter table public.user_sanctions alter column reason drop not null;

alter table public.user_sanctions
  add constraint user_sanctions_reason_required
    check (reason is not null or anonymized_at is not null);

grant select (reason_code) on table public.user_sanctions to authenticated;
