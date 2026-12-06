# Deploy: Vercel + Supabase

Production runs on Vercel (app, crons, analytics) and Supabase (Postgres, Auth, Storage,
Realtime, pg_cron), both in Seoul. Steps that need real keys are tracked as BLOCKER-B in
`docs/claude/03-plan.md`. Never copy local keys or local auth limits to production.

## 1. Plans

Vercel Hobby is for non-commercial use only. The class demo may use Hobby and the Supabase
Free plan; before any public or commercial launch move to **Vercel Pro** and **Supabase Pro**
(spec Q10, OI-8). Pro also gives daily database backups (see section 8).

## 2. Supabase project

1. Create the project in region **Northeast Asia (Seoul), `ap-northeast-2`**. Keep the DB password in a password manager.
2. Link and push the schema from a clean checkout of `main`:
   ```bash
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push            # applies supabase/migrations in order
   ```
   Migrations enable the extensions (`citext`, `pgcrypto`, `pg_trgm`, `pg_cron`), create the
   seven storage buckets with their size and MIME limits, the `teen_space` flag (off) and
   the pg_cron jobs. Check in the dashboard that all four extensions and buckets exist.
3. **Auth > URL configuration:** Site URL `https://<domain>`. Redirect URLs (the hosted
   version of `additional_redirect_urls` in `supabase/config.jsonc`):
   `https://<domain>/auth/callback` and, for previews, `https://*-<team>.vercel.app/auth/callback`.
4. **Auth > Providers > Email:** confirm email on, secure email change on. Keep the
   default rate limits; the local E2E raise is never copied. **Auth > Providers > Email >
   Password:** minimum length `8`, character requirements **none** (same as
   `supabase/config.jsonc`). Do not pick "letters and digits": GoTrue counts only ASCII
   letters and would refuse Cyrillic passwords such as `нууцүгээ123`. The app enforces
   "a letter (Cyrillic or Latin) + a digit" in its forms. The signup trigger also refuses any
   signup without the three signup consents (`consent_required`).
5. **Auth > SMTP (Resend):** host `smtp.resend.com`, port `465`, user `resend`, password =
   a Resend API key, sender = the verified `MAIL_FROM` address on your domain. Verify the
   domain in Resend first (SPF and DKIM records).
6. Feature flags: `teen_space` stays **off** in production until the legal review (spec Q18).
   `demo_content` stays **off** in production (demo rows hidden everywhere); the demo seed
   turns it on for a staging project and its clear turns it off.
7. **Auth > Hooks > Password Verification Attempt** (launch fix H2): Postgres function
   `public.hook_password_verification_attempt`. This is the per-account login lockout
   (5 failures / 15 min), and it also covers direct `/auth/v1/token` calls that skip the app.
   `supabase/config.jsonc` turns it on locally only; the hosted project needs it set in the
   dashboard. This hook type is not offered on every Supabase plan: if the dashboard does
   not show it, the app's own email/IP lockout still covers the login form, but direct API
   calls are limited only by GoTrue's per-IP `sign_in_sign_ups` limit. Then lower that limit
   and turn on CAPTCHA (Auth > Attack protection) before a public launch.
8. Database rate limits (launch fix M3) and consent-version checks (N3) ship in the
   migrations; nothing to configure. When a consent text changes, bump
   `src/config/consent-versions.ts` and add a migration that updates `consent_versions`.

## 3. Vercel project

1. Import the GitHub repo, framework Next.js, Node 24. Function region **Seoul (`icn1`)**.
2. Production environment variables (generate every secret with `openssl rand -base64 48`,
   one value per variable, never reused across projects):

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from Supabase > Settings > API |
| `SUPABASE_SERVICE_ROLE_KEY` | from Supabase > Settings > API (secret) |
| `SITE_URL` | `https://<domain>` (must match the browser origin) |
| `ID_HMAC_PEPPER`, `PHONE_HMAC_PEPPER`, `IP_HASH_SALT` | random; never change after launch (hashes depend on them) |
| `CRON_SECRET` | random; Vercel sends it as the cron bearer token |
| `REAUTH_SECRET` | random, separate from `IP_HASH_SALT` |
| `RESEND_API_KEY`, `MAIL_FROM` | Resend key (HTTP API, parent-link email) and verified sender |
| `TEEN_SPACE_ENABLED` | `false` |
| `TEEN_SIGNUP_CAP` | staffing-based, default `50` |
| `ID_IMAGE_MAX_AGE_DAYS` | `7` |
| `ANALYTICS_ENABLED` | `1`, and enable Web Analytics in the Vercel project |

Never set `TEST_UI_KIT`, `ADMIN_PASSWORD` or `SEED_CONFIRM` on Vercel.
3. Add the domain, then deploy `main`.

## 4. Crons and schedules

Vercel Cron (`vercel.json`, times in UTC; Ulaanbaatar is UTC+8). Each route answers 401
without `Authorization: Bearer $CRON_SECRET`.

| Route | UTC | Ulaanbaatar | Job |
|---|---|---|---|
| `/api/cron/purge-id-images` | 19:00 | 03:00 | delete undecided ID images older than `ID_IMAGE_MAX_AGE_DAYS` |
| `/api/cron/anonymize-accounts` | 19:30 | 03:30 | storage scrub + anonymize accounts 30 days after a deletion request |
| `/api/cron/note-clusters` | 20:00 | 04:00 | recompute context-note rater clusters |
| `/api/cron/purge-metadata` | 20:30 | 04:30 | retention purge (verification requests, audit, consents) |

pg_cron (inside the database, created by migrations): `refresh-metrics` hourly at :10,
`purge-rate-limits` hourly, `promote-teens` 16:05 UTC (00:05 UB), `purge-teen-archives`
16:20 UTC. Check them with `select jobname, schedule from cron.job;`.

## 5. First admin

From a trusted machine, with the production URL and service-role key only in the shell:
`ADMIN_EMAIL=... ADMIN_PASSWORD=... NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed:admin`.
Sign in at `/admin/login`, set up TOTP, change the password, clear the shell history.

## 6. Demo data

Run `npm run seed:demo` on a **staging** project only. The seed (and its clear) refuses any
Supabase URL whose host is not `localhost` or `127.0.0.1`, unless given `--force` and
`SEED_CONFIRM=<project-ref>` matching the URL (`https://<project-ref>.supabase.co`). It never
switches the `teen_space` flag: demo teens are admitted one by one through the service-role
`seed_allow_teen` RPC. Remove with `npm run seed:demo:clear`.

## 7. Post-deploy checks

- `GET /api/health` returns 200.
- `curl -i https://<domain>/api/cron/purge-metadata` returns 401 (no bearer).
- HTML responses carry CSP, `X-Content-Type-Options`, `Referrer-Policy` and `frame-ancestors 'none'`.
- Register, confirm by email (Resend), log in, post; `/stats` updates; `/admin` has no analytics script.
- Smoke E2E (`--grep @smoke`) against the production URL is part of T-M6-31; it needs a
  `baseURL` override in `playwright.config.ts` (today it targets the local port 3100).

## 8. Backups

Supabase Pro takes daily backups (7 days kept); add Point-in-Time Recovery for production
data. On the Free plan take a weekly `supabase db dump -f backup.sql` (schema and data) and
keep it encrypted off-site. Storage objects are not in DB backups. Test a restore into a
scratch project once before launch.

## 9. CI workflow check

Run `actionlint` once on `.github/workflows/*.yml` before the first push to GitHub
(`brew install actionlint && actionlint`). CI needs repo secrets only for the RLS and E2E
jobs (local Supabase in the runner, no production keys).
