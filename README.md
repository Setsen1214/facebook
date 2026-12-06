# truthlemma

A Mongolian-language social network where every account is one real, ID-verified person
(pseudonyms allowed). The product name is "truthlemma" (`APP_NAME` in `src/config/site.ts`).

## The problem

Mongolian social media is full of fake accounts, online marketplace scams and unsourced
news. People cannot tell who is real. This app gives each verified person one account, a
marketplace with trust scores and a public scam check, news with sources, corrections and
community context notes, and a separate, parent-linked teen space (behind a feature flag).
It follows the Mongolian Personal Data Protection Law (PDPL): logged consents, minimum
data, ID images deleted at decision, data export and account deletion.

- **Live URL:** TODO (set after the production deploy, see `docs/deploy.md`).
- **Status:** class demo build. Use demo data only until the legal review.

## Stack

Next.js 16 (App Router, Server Actions, `src/proxy.ts`), TypeScript strict, Tailwind 4, Zod.
Supabase: Postgres with RLS on every table, Auth (email + password), Storage, Realtime,
pg_cron, pg_trgm. Vitest (unit and RLS tests), Playwright (E2E, axe). Vercel with Vercel
Cron and Vercel Analytics.

## Run locally

Needs Node 24, Docker (OrbStack on macOS works well) and the Supabase CLI.

```bash
npm ci
supabase start            # local Postgres, Auth, Storage, Mailpit (Docker)
npm run env:local         # writes .env.local from `supabase status` plus random dev secrets
npm run db:reset          # applies supabase/migrations and regenerates src/types/database.types.ts
# add ADMIN_EMAIL and ADMIN_PASSWORD to .env.local, then:
npm run seed:admin        # first admin account
npm run seed:demo         # optional: invented Mongolian demo data
npm run dev               # http://localhost:3000
```

Auth emails (confirm, reset) land in Mailpit at http://127.0.0.1:54324. The parent-link
email uses a file outbox (`.outbox/`) locally. Remove demo data with `npm run seed:demo:clear`.
After any `db:reset`, run `seed:admin` again.

## First admin

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local` (or in the shell) and run
`npm run seed:admin`. It is idempotent: it creates or confirms the user and gives it the
`admin` role, and never prints the password. Then sign in at `/admin/login`, set up TOTP,
and change the password in `/settings`. Staff roles are managed in `/admin/users`.

## Environment variables

Read only in `src/config/env.ts` (validated with Zod). Template: `.env.example`.

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | server | Service role (whitelisted files and seed scripts only) |
| `SITE_URL` | server | Public origin; mutating requests must come from it |
| `ID_HMAC_PEPPER` | server | HMAC pepper for register numbers |
| `PHONE_HMAC_PEPPER` | server | HMAC pepper for phone numbers (scam check) |
| `IP_HASH_SALT` | server | Salt for hashed IPs in rate limits |
| `CRON_SECRET` | server | Bearer token for `/api/cron/*` |
| `REAUTH_SECRET` | server | HMAC key for the data-export re-auth cookie |
| `RESEND_API_KEY` | server | Parent-link email (file outbox when unset) |
| `MAIL_FROM` | server | Sender for the parent-link email |
| `TEEN_SPACE_ENABLED` | server | Fallback for the `teen_space` flag when the DB row is missing |
| `TEEN_SIGNUP_CAP` | server | Max active teen accounts (default 50) |
| `ID_IMAGE_MAX_AGE_DAYS` | server | Undecided ID images are purged after this (default 7) |
| `ANALYTICS_ENABLED` | server | `1` loads Vercel Analytics (Vercel only) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seed | `npm run seed:admin` only |
| `SUPABASE_DB_URL` | CI | RLS test harness |
| `TEST_UI_KIT` | E2E | Shows `/ui-kit` on the E2E server; never in production |
| `SEED_CONFIRM` | seed | Project ref; needed (with `--force`) to seed a non-local Supabase URL |

## Scripts and tests

| Command | What it does |
|---|---|
| `npm run lint`, `npm run typecheck` | ESLint, `tsc --noEmit` |
| `npm test` | Unit tests (Vitest, no Docker) |
| `npm run test:rls` | RLS and SQL tests against local Supabase |
| `npx playwright test --workers=2` | E2E on a production build (port 3100), 360 and 1280 px |
| `npm run check:lines` | Every code file and migration under 100 non-blank lines |
| `node scripts/scan-secrets.mjs` | Secret scan |
| `node scripts/rls-coverage.mjs` | Fails when a table has no RLS test |
| `npm run db:types` | Regenerates DB types |

Local gate before a commit: lint, typecheck, `npm test`, `npm run test:rls`,
`npm run check:lines`, `npm run build`, and E2E at the end of a part.

Manual checks before a demo: every screen at 360 px wide, one pass with a screen reader
(VoiceOver or NVDA), and all copy read by a native Mongolian speaker.

## Demo data

`npm run seed:demo` adds 30 adults, 10 businesses, 8 teens with a linked parent, 150 posts,
40 listings with reviews, 5 invented outlets with 30 articles, context notes, 40 teen posts
and a few scam reports. Every row has `is_demo = true`, shows a "Demo" label, and never
counts in `/stats`, metrics or invite counts. Demo accounts use `@demo.invalid` emails and
cannot log in. The seed refuses to run twice and refuses production without `--force`.
The teen flag stays off; to see the teen demo content, set `feature_flags.teen_space` to
`true` (Supabase Studio or SQL) and back to `false` afterwards.

## Folder map

```
src/app            routes (App Router), app/api for HTTP endpoints and crons
src/components     ui/ primitives, features/<area>/ components, layout/
src/hooks          client hooks
src/lib            pure helpers, i18n/mn/* (all Mongolian copy), api-client
src/server         actions/ (thin Server Actions), services/, db/, validators/
src/config         env.ts, site.ts, flags.ts
src/types          shared types, database.types.ts (generated)
src/proxy.ts       session, guards, CSP nonce
supabase           migrations/, seed/ (admin and demo scripts), config.jsonc
tests              unit/, rls/, e2e/
scripts            check-lines, scan-secrets, rls-coverage, local-env
docs               deploy.md, security-review.md, claude/ (spec and plan)
```

Request flow: component -> hook -> `lib/api-client` or Server Action -> service -> `server/db`.

## Team roles

| Role | Owns |
|---|---|
| A | Auth, verification, admin |
| B | Feed, DMs, notifications |
| C | Marketplace, news |
| D | Teen space, growth, demo seed, tests |
