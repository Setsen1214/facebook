# Security review checklist (M6, AC-M6-06)

Status: completed for the demo build on 2026-12-06. Every item links the tests that prove
it. Re-run before each release: `npm test`, `npm run test:rls`, `npx playwright test`,
`node scripts/rls-coverage.mjs`, `node scripts/scan-secrets.mjs --history`.

## Data access (RLS)

- [x] Every `public` table has RLS enabled and forced, and is named in an RLS test file:
  [`scripts/rls-coverage.mjs`](../scripts/rls-coverage.mjs) (report, fails on a gap),
  [`tests/rls/rls-coverage.rls.test.ts`](../tests/rls/rls-coverage.rls.test.ts),
  [`tests/rls/schema-rls.rls.test.ts`](../tests/rls/schema-rls.rls.test.ts).
- [x] Age separation in the database (teen space vs Main, no adult contact):
  [`space-isolation`](../tests/rls/space-isolation.rls.test.ts), [`teen-isolation`](../tests/rls/teen-isolation.rls.test.ts),
  [`teen-adult-contact`](../tests/rls/teen-adult-contact.rls.test.ts), [`teen-flag-off`](../tests/rls/teen-flag-off.rls.test.ts).
- [x] Staff access needs AAL2 (TOTP): [`staff-aal2`](../tests/rls/staff-aal2.rls.test.ts), [`admin-sessions`](../tests/rls/admin-sessions.rls.test.ts).
- [x] Register numbers never stored in plain text; only HMACs: [`no-plain-register-number`](../tests/rls/no-plain-register-number.rls.test.ts), [`id-hashes`](../tests/rls/id-hashes.rls.test.ts), [`hmac.test.ts`](../tests/unit/lib/hmac.test.ts).
- [x] Storage buckets: owner folders, private ID and evidence buckets: [`storage-id-docs`](../tests/rls/storage-id-docs.rls.test.ts), [`storage-public`](../tests/rls/storage-public.rls.test.ts), [`storage-scam-evidence`](../tests/rls/storage-scam-evidence.rls.test.ts), [`storage-teen-media`](../tests/rls/storage-teen-media.rls.test.ts), [`storage-outlet-docs`](../tests/rls/storage-outlet-docs.rls.test.ts).
- [x] Service-role client only in whitelisted files: [`lint-rules.test.ts`](../tests/unit/guards/lint-rules.test.ts).

## Requests

- [x] CSRF: Origin check on Server Actions and mutating routes: [`origin.test.ts`](../tests/unit/lib/origin.test.ts), [`csrf.spec.ts`](../tests/e2e/csrf.spec.ts).
- [x] XSS: no raw-HTML sinks; stored payloads render inert: [`no-dangerous-html.test.ts`](../tests/unit/guards/no-dangerous-html.test.ts), [`xss-stored.spec.ts`](../tests/e2e/xss-stored.spec.ts).
- [x] Security headers and nonce CSP on HTML: [`csp.test.ts`](../tests/unit/middleware/csp.test.ts), [`headers.spec.ts`](../tests/e2e/headers.spec.ts).
- [x] Rate limits per overview 6.3: [`rate-limit-table.test.ts`](../tests/unit/actions/rate-limit-table.test.ts), [`rate-limits.rls.test.ts`](../tests/rls/rate-limits.rls.test.ts).
- [x] Uploads: size, MIME and magic bytes on every path: [`tests/unit/uploads/`](../tests/unit/uploads), [`magic-bytes.test.ts`](../tests/unit/lib/magic-bytes.test.ts).
- [x] Cron routes need the bearer secret: [`cron-bearer-all.test.ts`](../tests/unit/api/cron-bearer-all.test.ts), [`cron-auth.test.ts`](../tests/unit/lib/cron-auth.test.ts).
- [x] Enumeration-safe auth messages and login lockout: [`auth-login.test.ts`](../tests/unit/services/auth-login.test.ts), [`auth-lockout.spec.ts`](../tests/e2e/auth-lockout.spec.ts).

## Privacy (PDPL)

- [x] Consents logged at signup: [`consents.rls.test.ts`](../tests/rls/consents.rls.test.ts), [`signup-triggers`](../tests/rls/signup-triggers.rls.test.ts).
- [x] Data export of every user table, own rows only, with re-auth: [`export.test.ts`](../tests/unit/services/export.test.ts), [`export-sections.rls.test.ts`](../tests/rls/export-sections.rls.test.ts), [`user-activity-days`](../tests/rls/user-activity-days.rls.test.ts).
- [x] Deletion, anonymization and storage scrub: [`account-deletion`](../tests/rls/account-deletion.rls.test.ts), [`anonymize`](../tests/rls/anonymize.rls.test.ts), [`storage-scrub`](../tests/rls/storage-scrub.rls.test.ts), [`cron-anonymize.test.ts`](../tests/unit/services/cron-anonymize.test.ts).
- [x] Retention jobs: [`purge-metadata`](../tests/rls/purge-metadata.rls.test.ts), [`cron-purge.test.ts`](../tests/unit/api/cron-purge.test.ts).
- [x] No PII in logs: [`logger.test.ts`](../tests/unit/lib/logger.test.ts), [`no-pii-logs.spec.ts`](../tests/e2e/no-pii-logs.spec.ts).
- [x] No analytics on `/admin`: [`analytics.spec.ts`](../tests/e2e/analytics.spec.ts).

## Secrets and demo data

- [x] No secrets in git: [`scan-secrets.test.ts`](../tests/unit/scripts/scan-secrets.test.ts) (`node scripts/scan-secrets.mjs --history`).
- [x] Demo data flagged, labelled, excluded from metrics, cannot log in, clearable: [`seed-demo`](../tests/rls/seed-demo.rls.test.ts), [`seed-clear`](../tests/rls/seed-clear.rls.test.ts), [`demo-exclusion`](../tests/rls/demo-exclusion.rls.test.ts), [`demo-label.spec.ts`](../tests/e2e/demo-label.spec.ts), [`guard.test.ts`](../tests/unit/seed/guard.test.ts).

## Open items (need keys or people)

- Production secrets, Resend domain and the final domain (BLOCKER-B, `docs/deploy.md`).
- Lawyer review before public launch (spec Q13); teen space stays off until then.
- Penetration test by someone outside the team before public launch.
