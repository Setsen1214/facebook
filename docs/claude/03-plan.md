# 03 - Plan (index + M0-M2): Mongolian verified-identity social network

Status: STEP 3 output. Waiting for "plan approved". Part 2 (M3-M6, risks, AC coverage table) is in `03-plan-2.md`.
Source: `02-spec.md`, `02-spec-data.md`, `02-spec-features.md`. Layout: `/Users/secen/.claude/templates/fullstack/STRUCTURE.md` plus the spec additions (`src/server/actions/`, `src/proxy.ts`, `supabase/`, `tests/rls/`, `scripts/`, `.github/workflows/`).

## 0. Legend and rules for the executor

- Root: `/Users/secen/Projects/web-apps/Facebook`. Paths below are relative to it. `{a,b}` is brace expansion (two files).
- Test commands (all defined in T-M0-03/T-M0-15):
  - `U <path>` = `npx vitest run <path>` (unit, no Docker).
  - `R <path>` = `npx vitest run -c vitest.rls.config.ts <path>` (needs `supabase start`).
  - `E <path>` = `npx playwright test <path>` (needs `supabase start` + `npm run dev`).
  - `GATE` = `npm run lint && npm run typecheck && npm test && npm run check:lines`.
- Every TS/TSX file stays under 100 non-blank lines. Every SQL file under 100 lines. If a file would grow past ~80, split it before writing. One component, hook, service, action, route or validator per file (small related schemas may share a `*.schema.ts` file).
- SQL files: `supabase/migrations/<ts>_<m>_<name>.sql`. Create with `supabase migration new <m>_<name>` one at a time, so timestamps increase in dependency order. Never edit an applied migration after its milestone is merged; add a new `create or replace` migration instead.
- After every DB batch run `npm run db:types` (regenerates `src/types/database.types.ts`, excluded from the line rule). Only one agent runs it at a time.
- All Mongolian copy lives in `src/lib/i18n/mn/<feature>.ts` (imported directly, no aggregator file). Never write the strings "Facebook" or a real brand.
- Request flow is enforced: component -> hook -> `lib/api-client` or Server Action -> service -> `server/db`. Only services import `server/db`.
- Service-role client only in whitelisted files (overview 4.3).
- Hot files that several tasks edit (never in two parallel batches): `package.json`, `src/proxy.ts`, `next.config.ts`, `eslint.config.mjs`, `.github/workflows/ci.yml`, `tests/rls/harness/users.ts`, `src/types/database.types.ts`.

### Execution model

- Executor runs one batch (3-6 tasks) at a time. Checker runs `GATE` plus the batch's `Done` commands after each batch. Fix before the next batch.
- Batches marked `PAR with X` touch disjoint files and may run at the same time in separate executor runs. Otherwise run in order.
- Git: one feature branch per part (names below). At part end: `GATE` green, then `git add -A && git commit -m "<message>"`. Merge to `main` locally with `git merge --squash` after the checker passes. No remote exists yet; CI runs only after the BLOCKER-A step.

### BLOCKER checkpoints (user input needed)

- **BLOCKER-A: needs user keys/accounts.** Reached after T-M2-70. Needs: Supabase cloud project (region ap-northeast-2) URL, anon key, service-role key, DB password; Vercel account/project; Resend API key and verified sender (SMTP + HTTP); GitHub org repo. Everything before this point runs only on local Supabase (Docker) and needs no keys.
- **BLOCKER-B: needs user keys/accounts.** Before T-M6-31. Needs: production `CRON_SECRET`, peppers (`ID_HMAC_PEPPER`, `PHONE_HMAC_PEPPER`, `IP_HASH_SALT`), `RESEND_API_KEY` for the parent-link email, final domain decision. Teen email works locally through the file outbox adapter (T-M5-15), so M5 does not need keys.
- Executor must stop and report at each BLOCKER. Do not invent keys. Local keys from `supabase status` are fine for `.env.local`.

---

## M0 Foundation (branch `feat/m0-foundation`)

**Batch M0-A** (seq): T-M0-01..05. **Batch M0-B** (T-M0-06..09, lib track) is PAR with **M0-C** (T-M0-10..14, DB track) after M0-A. **Batch M0-D** (T-M0-15..17) after B and C. **Batch M0-E** (T-M0-18..22, UI + CI) is PAR with M0-D. Then T-M0-23 gate.

- [x] **T-M0-01 Standard folders + git** — Files: run `bash ~/.claude/templates/apply_structure.sh .`; `.gitignore` (`.env*` except `.env.example`, `node_modules`, `.next`, `.outbox`, `supabase/.temp`); `git init -b main`; `git checkout -b feat/m0-foundation`. Deps: none. Done: `ls src/server/services STRUCTURE.md` succeeds and `git status` is clean after first commit. AC: AC-M0-05 (gitignore).
- [x] **T-M0-02 Next.js scaffold** — Files: `package.json`, `tsconfig.json` (strict), `next.config.ts` (`serverActions.bodySizeLimit: '4mb'`, `allowedOrigins`), `postcss.config.mjs`, `tailwind.config.ts`, `src/app/{layout.tsx,globals.css,page.tsx}`. Do: write by hand (no create-next-app because `docs/` exists). Deps: T-M0-01. Done: `npm run build`. AC: AC-M0-01 (partial).
- [x] **T-M0-03 Lint + Vitest config** — Files: `eslint.config.mjs` (no-console; no-restricted-imports for `@/server/db/service-client` outside whitelist; no-restricted-syntax for `process.env` outside `src/config/env.ts`), `vitest.config.ts`, `vitest.rls.config.ts`, `package.json` scripts (`lint`, `typecheck`, `test`, `test:rls`, `check:lines`, `db:types`), `tests/unit/smoke.test.ts`. Deps: T-M0-02. Done: `npm run lint && npm run typecheck && U tests/unit/smoke.test.ts`. AC: AC-M0-01, AC-M0-09 (no-console), AC-M0-10 (rule).
- [x] **T-M0-04 100-line checker** — Files: `scripts/check-lines.mjs`, `tests/unit/scripts/check-lines.test.ts`. Do: scan `.ts/.tsx` (skip `database.types.ts`, `node_modules`) and `supabase/migrations/*.sql`; fail at 100 or more non-blank lines. Deps: T-M0-03. Done: `U tests/unit/scripts/check-lines.test.ts && npm run check:lines`. AC: AC-M0-02, AC-X-02.
- [x] **T-M0-05 Config + env** — Files: `src/config/site.ts` (`APP_NAME = "Бодит"` with TODO), `src/config/env.ts` (Zod, only reader of `process.env`, clear boot error), `.env.example` (every var of overview 4.5, no values), `tests/unit/config/env.test.ts`. Deps: T-M0-03. Done: `U tests/unit/config/env.test.ts`. AC: AC-M0-04, AC-M0-05.
  - Addition (done in batch M0-B): `src/instrumentation.ts` calls `getEnv()` in `register()`, so missing vars stop the server at boot, not on first use; `tests/unit/config/instrumentation.test.ts`. Verified: `next start` with no env fails with "Invalid environment configuration".

- [x] **T-M0-06 http helpers + API types** — Files: `src/server/http.ts` (`ok`, `fail`, code-to-status map), `src/types/api.ts` (`ApiResult`, `ErrorCode`), `tests/unit/server/http.test.ts`. Deps: T-M0-03. Done: `U tests/unit/server/http.test.ts` (fail() hides Error message/stack). AC: AC-M0-06.
- [x] **T-M0-07 Logger + utils** — Files: `src/lib/logger.ts` (redacts password, token, email, birthdate, phone, image, id), `src/lib/{utils,constants}.ts`, `tests/unit/lib/logger.test.ts`. Deps: T-M0-03. Done: `U tests/unit/lib/logger.test.ts`. AC: AC-M0-09.
- [x] **T-M0-08 i18n scaffold** — Files: `src/lib/i18n/mn/{common,errors}.ts` (Mongolian message for every error code of overview 4.2), `src/lib/i18n/format.ts`, `tests/unit/lib/i18n-errors.test.ts`. Deps: T-M0-06. Done: `U tests/unit/lib/i18n-errors.test.ts` (every code has a message). AC: support for AC-M0-06.
- [x] **T-M0-09 Guard tests (grep + lint)** — Files: `tests/unit/guards/{brand,env-usage,signin-usage,lint-rules}.test.ts`. Do: fail if "Facebook" in `src/ supabase/ README.md`; `APP_NAME` literal outside `site.ts` and `i18n`; `process.env` outside `env.ts`; `signInWithPassword` outside `src/server/`; ESLint API on fixture strings proves `service-client` import and `console.log` fail. Deps: T-M0-05, T-M0-03. Done: `U tests/unit/guards`. AC: AC-M0-04, AC-M0-05, AC-M0-09, AC-M0-10, AC-M1-08.

- [x] **T-M0-10 Supabase init + local stack** — Files: `supabase/config.toml` (auth email confirm on, inbucket on, storage on), `scripts/local-env.mjs` (writes `.env.local` from `supabase status -o env`), `package.json` (`db:reset`). Deps: T-M0-03; Docker running. Done: `supabase start && supabase status` shows API URL. AC: AC-M0-03 (partial).
  - Note (batch M0-C): Supabase CLI 3.5 writes `supabase/config.jsonc`, not `config.toml`; the local mail catcher is Mailpit (`local_smtp`, port 54324), not Inbucket. `project_id` set to `bodit` (brand guard). Extra script `env:local` runs `scripts/local-env.mjs`.
- [x] **T-M0-11 Extensions migration** — Files: `supabase/migrations/<ts>_m0_extensions.sql` (pg_trgm, citext, pgcrypto, pg_cron). Deps: T-M0-10. Done: `supabase db reset` exits 0. AC: support.
- [x] **T-M0-12 rate_limits + functions** — Files: `supabase/migrations/<ts>_m0_{rate_limits,fn_check_rate_limit,fn_peek_rate_limit}.sql` (table, no grants, force RLS, fixed-window upsert, authenticated subject forced to `auth.uid()`, hourly `purge_rate_limits` cron). Deps: T-M0-11. Done: `supabase db reset`. AC: AC-M0-07 (DB).
- [x] **T-M0-13 feature_flags + small helpers** — Files: `supabase/migrations/<ts>_m0_{feature_flags,fn_user_age,fn_is_feature_on}.sql` (flag `teen_space` seeded false; `user_age` on Asia/Ulaanbaatar date). Deps: T-M0-11. Done: `supabase db reset`. AC: AC-M0-13 (DB).
- [x] **T-M0-14 DB clients + generated types** — Files: `src/server/db/{browser-client,server-client,service-client}.ts` (`service-client` has `import "server-only"`), `src/types/database.types.ts` (generated). Do: add `@supabase/ssr`, `@supabase/supabase-js`, `server-only`. Deps: T-M0-12, T-M0-13, T-M0-05. Done: `npm run db:types && npm run typecheck`. AC: support (overview 4.3).

- [x] **T-M0-15 RLS harness** — Files: `tests/rls/harness/{admin,as,users}.ts`, `tests/rls/README.md`. Do: create `anon`, `user_main`, `user_main_verified`, `teen`, `parent`, `moderator`, `admin` with real JWTs through the local stack; `as(user).from(table)`. Roles and verified state are completed in T-M1-05. Deps: T-M0-14. Done: `R tests/rls/harness.test.ts` (harness signs in all users). AC: AC-M0-08.
- [x] **T-M0-16 M0 RLS tests** — Files: `tests/rls/{schema-rls,rate-limits,feature-flags}.rls.test.ts`. Do: SQL check that every `public` table has RLS enabled and forced; limit allows `max` and denies next with `retry_after_sec > 0`; forged subject ignored; `rate_limits` not selectable; flags readable, not writable. Deps: T-M0-15. Done: `R tests/rls`. AC: AC-M0-03, AC-M0-07, AC-M0-13.
- [x] **T-M0-17 Services: rate limit, flags, hmac** — Files: `src/server/services/{rate-limit,flags}.service.ts`, `src/config/flags.ts` (DB value, else env fallback), `src/lib/hmac.ts` (hmac, ip-hash), `tests/unit/{services/rate-limit,config/flags,lib/hmac}.test.ts`. Deps: T-M0-14, T-M0-06. Done: `U tests/unit/services/rate-limit.test.ts tests/unit/config/flags.test.ts tests/unit/lib/hmac.test.ts`. AC: AC-M0-13, AC-M0-07.

- [x] **T-M0-18 UI kit A** — Files: `src/components/ui/{Button,Input,Card,Badge,Avatar}.tsx`. Do: 44 px targets, visible focus ring, labels bound. Deps: T-M0-08. Done: `npm run typecheck`. AC: AC-M0-11 (part).
- [x] **T-M0-19 UI kit B** — Files: `src/components/ui/{Modal,Skeleton,EmptyState,Toast}.tsx`. Deps: T-M0-18. Done: `npm run typecheck`. AC: AC-M0-11 (part).
- [x] **T-M0-20 Layout + online hook** — Files: `src/components/layout/{Shell,Header,BottomNav,Sidebar,OfflineBanner}.tsx`, `src/hooks/useOnlineStatus.ts`. Deps: T-M0-19. Done: `npm run typecheck`. AC: support (AC-M6-04).
- [x] **T-M0-21 Playwright + axe smoke** — Files: `playwright.config.ts`, `src/app/(public)/ui-kit/page.tsx` (404 in production), `tests/e2e/ui-kit.smoke.spec.ts` (`@smoke`, axe). Deps: T-M0-20. Done: `E tests/e2e/ui-kit.smoke.spec.ts`. AC: AC-M0-11.
- [x] **T-M0-22 CI + secret scan** — Files: `.github/workflows/{ci,nightly}.yml` (lint, typecheck, vitest, `supabase start` + RLS, `supabase db reset`, check-lines, Playwright `@smoke`; nightly full), `scripts/scan-secrets.mjs`, `tests/unit/scripts/scan-secrets.test.ts`. Deps: T-M0-21, T-M0-16. Done: `U tests/unit/scripts/scan-secrets.test.ts` and `actionlint` on both workflows. AC: AC-M0-12, AC-X-03.
  - Note (batch M0-E): `actionlint` is not installed locally and running it through Docker was not permitted, so both workflows were checked with a js-yaml parse plus a structure check (jobs have `runs-on` and steps; each step has exactly one of `uses`/`run`). Run `actionlint` once the GitHub remote exists (BLOCKER-A). E2E uses port 3100 (`E2E_PORT`) so another local app on 3000 is never reused.
- [x] **T-M0-23 M0 gate + commit** — Do: run `npm ci && GATE && R tests/rls && supabase db reset`. Commit: `feat(m0): foundation, local supabase, rls harness, ui kit, ci`. AC: AC-M0-01 (all of AC-M0 verified).

---

## M1 Auth, admin basics, growth, verification (branches per part)

Order: Part A auth -> Part B admin basics -> Part C growth -> Part D verification -> Part E stats. Stats come last because `stats_public` needs `verifications`.

### Part A: Auth (branch `feat/m1-auth`)

**Batch M1-A** (DB, seq): T-M1-01..04. **Batch M1-B** (T-M1-05..06 RLS tests) after A. **Batch M1-C** (lib track, T-M1-07..09) PAR with A and B. **Batch M1-D** (services, T-M1-10..13) after A, C. **Batch M1-E** (forms, T-M1-14..17) PAR with D after C (UI files only; actions needed at runtime from T-M1-13). **Batch M1-F** (T-M1-18..19 e2e) after D, E. **Batch M1-G** (deletion + export, T-M1-20..24). **Batch M1-H** (T-M1-25..27: tests + commit).

- [ ] **T-M1-01 profiles, profile_private, user_roles** — Files: `supabase/migrations/<ts>_m1_{profiles,profile_private,user_roles}.sql` (column grants, RLS per data doc 3). Deps: M0. Done: `supabase db reset`. AC: AC-M1-13 (DB).
- [ ] **T-M1-02 consents + signup/birthdate triggers** — Files: `supabase/migrations/<ts>_m1_{consents,trg_signup,trg_birthdate}.sql`. Do: signup trigger creates profile, private row, `user_roles(user)`, handle, space by age, `ref_source` from metadata, consent rows from metadata (terms, privacy, cross_border + version); under-13 raises; birthdate immutable; no IP column. Deps: T-M1-01. Done: `supabase db reset`. AC: AC-M1-01, AC-M1-03 (DB), AC-M1-04, AC-M1-22.
- [ ] **T-M1-03 Sanctions, helpers, activity** — Files: `supabase/migrations/<ts>_m1_{user_sanctions,fn_helpers,user_activity}.sql` (`has_role`, `is_staff`, `my_space`, `is_active`, `user_activity_days`, `touch_activity`, `touch_login` without teen logic). Deps: T-M1-01. Done: `supabase db reset`. AC: support (AC-M2-29, AC-M1-16).
- [ ] **T-M1-04 Audit log + admin sessions** — Files: `supabase/migrations/<ts>_m1_{admin_audit_log,fn_write_audit,admin_sessions}.sql`. Deps: T-M1-03. Done: `supabase db reset && npm run db:types`. AC: AC-M1-18 (DB).
- [ ] **T-M1-05 Harness roles + profile RLS tests** — Files: `tests/rls/harness/users.ts` (edit: roles via service client, `user_main_verified` row), `tests/rls/{profiles,profile-private}.rls.test.ts`. Deps: T-M1-04. Done: `R tests/rls/profiles.rls.test.ts tests/rls/profile-private.rls.test.ts`. AC: AC-M0-08, AC-X-01.
- [ ] **T-M1-06 Roles/consents/audit/trigger RLS tests** — Files: `tests/rls/{user-roles,consents,admin-audit-log,signup-triggers}.rls.test.ts`. Do: role writes denied, metadata role ignored at DB level, audit immutable, under-13 insert rejected via direct signup, consent rows have no IP column. Deps: T-M1-05. Done: `R tests/rls`. AC: AC-M1-01, AC-M1-03, AC-M1-13, AC-M1-18, AC-M1-22.

- [ ] **T-M1-07 age + password libs** — Files: `src/lib/{age,password-strength}.ts`, `tests/unit/lib/{age,password-strength}.test.ts` (boundary day on Asia/Ulaanbaatar; weak/ok/strong). Deps: M0. Done: `U tests/unit/lib/age.test.ts tests/unit/lib/password-strength.test.ts`. AC: AC-M1-03, AC-M1-05.
- [ ] **T-M1-08 Auth validators** — Files: `src/server/validators/{auth,auth-password}.schema.ts`, `tests/unit/validators/auth.schema.test.ts`. Do: all rows of AC-M1-02; a pseudonym display name passes. Deps: T-M1-07. Done: `U tests/unit/validators/auth.schema.test.ts`. AC: AC-M1-02, AC-X-07.
- [ ] **T-M1-09 Auth i18n + types** — Files: `src/lib/i18n/mn/{auth,consents}.ts`, `src/config/consent-versions.ts`, `src/types/auth.ts`. Deps: T-M0-08. Done: `npm run typecheck`. AC: support (AC-M1-22).
- [ ] **T-M1-10 Register service** — Files: `src/server/services/auth-register.service.ts`, `src/server/db/queries/profiles.ts`, `tests/unit/services/auth-register.test.ts`. Do: rate limit 5/h per IP-hash, age check (`AGE_RESTRICTED`; 13-15 only if flag on, else nothing created), `signUp` with metadata, identical response for existing email. Deps: T-M1-08, T-M0-17. Done: `U tests/unit/services/auth-register.test.ts`. AC: AC-M1-01, AC-M1-03, AC-M1-04, AC-M1-21.
- [ ] **T-M1-11 Login service** — Files: `src/server/services/auth-login.service.ts`, `src/lib/login-redirect.ts`, `tests/unit/services/{auth-login,login-redirect}.test.ts`. Do: peek limits (email-hash and IP-hash), block even with correct password, count failures, clear email key on success, generic error, redirect by space/role, SUSPENDED/deactivated check. Deps: T-M1-08, T-M0-17. Done: `U tests/unit/services/auth-login.test.ts tests/unit/services/login-redirect.test.ts`. AC: AC-M1-06, AC-M1-07, AC-M1-08.
- [ ] **T-M1-12 Password/session service** — Files: `src/server/services/auth-password.service.ts`, `tests/unit/services/auth-password.test.ts`. Do: reset request (identical response, rate limit), reset, change password (needs current), change email (old stays active), resend verification, `logoutEverywhere` (global scope). Deps: T-M1-08. Done: `U tests/unit/services/auth-password.test.ts`. AC: AC-M1-10, AC-M1-11, AC-M1-12.
- [ ] **T-M1-13 Auth actions + middleware session** — Files: `src/server/actions/{auth,auth-password}.actions.ts`, `src/proxy.ts` (session refresh, redirects by space), `src/lib/middleware/session.ts`, `src/server/db/server-client.ts` (edit: remember-me cookie options). Deps: T-M1-10..12. Done: `U tests/unit/middleware/session.test.ts` (add file) and `npm run typecheck`. AC: AC-M1-06, AC-M1-09.

- [ ] **T-M1-14 PasswordInput + StrengthMeter** — Files: `src/components/ui/{PasswordInput,StrengthMeter}.tsx`, `tests/unit/ui/password-input.test.tsx`. Deps: T-M1-07. Done: `U tests/unit/ui/password-input.test.tsx` (toggle switches type, keyboard, accessible name). AC: AC-M1-05.
- [ ] **T-M1-15 Register form + page** — Files: `src/hooks/useActionForm.ts`, `src/components/features/auth/{BirthdateSelect,ConsentCheckboxes,RegisterForm}.tsx`, `src/app/(auth)/register/page.tsx`. Do: cross-border box separate and unchecked; field errors from `error.fields`. Deps: T-M1-09, T-M1-14. Done: `npm run typecheck` (behaviour in T-M1-18). AC: AC-M1-02, AC-M1-05, AC-M1-22.
- [ ] **T-M1-16 Login + forgot pages** — Files: `src/components/features/auth/{LoginForm,ForgotPasswordForm}.tsx`, `src/app/(auth)/{login,forgot-password}/page.tsx`. Deps: T-M1-15. Done: `npm run typecheck`. AC: AC-M1-06, AC-M1-07.
- [ ] **T-M1-17 Reset + verify-email + callback** — Files: `src/components/features/auth/{ResetPasswordForm,VerifyEmailPanel}.tsx`, `src/hooks/useCooldown.ts`, `src/app/(auth)/{reset-password,verify-email}/page.tsx`, `src/app/auth/callback/route.ts`. Deps: T-M1-16. Done: `npm run typecheck`. AC: AC-M1-11, AC-M1-06 (resend prompt).

- [ ] **T-M1-18 E2E register + login** — Files: `tests/e2e/helpers/inbucket.ts`, `tests/e2e/auth-register.spec.ts`. Do: register, read mail from Inbucket, confirm, login; under-13 rejected; 13-15 flag-off message; redirects by space. Deps: T-M1-13, T-M1-17. Done: `E tests/e2e/auth-register.spec.ts`. AC: AC-M1-01, AC-M1-03, AC-M1-04, AC-M1-06.
- [ ] **T-M1-19 E2E lockout, cookies, reset** — Files: `tests/e2e/{auth-lockout,auth-session}.spec.ts`. Do: 5 failures lock even with right password; remember-me cookie flags; logout everywhere; reset flow; register/waitlist rate limit. Deps: T-M1-18. Done: `E tests/e2e/auth-lockout.spec.ts tests/e2e/auth-session.spec.ts`. AC: AC-M1-07, AC-M1-09, AC-M1-10, AC-M1-11, AC-M1-21.

- [ ] **T-M1-20 Deletion DB + anonymize v1 + cron** — Files: `supabase/migrations/<ts>_m1_{account_deletion,fn_anonymize_user}.sql`, `src/lib/cron-auth.ts`, `src/server/services/cron-anonymize.service.ts`, `src/app/api/cron/anonymize-accounts/route.ts`. Deps: T-M1-04. Done: `supabase db reset && U tests/unit/lib/cron-auth.test.ts` (add). AC: AC-M1-20.
- [ ] **T-M1-21 Account service + actions** — Files: `src/server/services/auth-account.service.ts`, `src/server/actions/auth-account.actions.ts`, `tests/unit/services/auth-account.test.ts`. Do: delete (password check, deactivate, return anonymize date), cancel within 30 days. Deps: T-M1-20, T-M1-12. Done: `U tests/unit/services/auth-account.test.ts`. AC: AC-M1-20.
- [ ] **T-M1-22 Export service + route** — Files: `src/server/services/export.service.ts`, `src/lib/reauth.ts`, `src/app/api/me/export/route.ts`, `tests/unit/services/export.test.ts`. Do: re-auth within 10 min, 3/day limit, excludes other users and ID images. Deps: T-M1-12. Done: `U tests/unit/services/export.test.ts`. AC: AC-M1-19.
- [ ] **T-M1-23 Settings page + forms** — Files: `src/app/(main)/settings/page.tsx`, `src/components/features/auth/{PasswordChangeForm,EmailChangeForm}.tsx`, `src/lib/i18n/mn/settings.ts`. Deps: T-M1-13. Done: `npm run typecheck`. AC: AC-M1-12.
- [ ] **T-M1-24 Delete + export panels** — Files: `src/components/features/auth/{DeleteAccountPanel,ExportPanel,LogoutEverywhereButton}.tsx`. Deps: T-M1-21, T-M1-22, T-M1-23. Done: `npm run typecheck`. AC: AC-M1-19, AC-M1-20.

- [ ] **T-M1-25 Deletion RLS + anonymize tests** — Files: `tests/rls/{account-deletion,anonymize}.rls.test.ts`. Do: PII rows gone, tombstone profile, audit and consent proof kept without PII. Deps: T-M1-20. Done: `R tests/rls/account-deletion.rls.test.ts tests/rls/anonymize.rls.test.ts`. AC: AC-M1-20, AC-X-01.
- [ ] **T-M1-26 E2E settings** — Files: `tests/e2e/settings.spec.ts`. Do: change password, change email, export JSON, delete then cancel. Deps: T-M1-24. Done: `E tests/e2e/settings.spec.ts`. AC: AC-M1-12, AC-M1-19, AC-M1-20.
- [ ] **T-M1-27 Part A gate + commit** — Do: `GATE && R tests/rls && E tests/e2e/auth-*.spec.ts`. Commit on `feat/m1-auth`: `feat(auth): register, login, lockout, password flows, settings, export, delete`. AC: part A.

### Part B: Admin basics (branch `feat/m1-admin-basics`)

**Batch M1-I** (T-M1-28..31) seq. **Batch M1-J** (T-M1-32..37).

- [ ] **T-M1-28 Admin session lib + guard** — Files: `src/lib/admin-session.ts` (pure, injectable clock, 8 h), `src/server/services/admin-guard.service.ts` (role from `user_roles`, AAL2), `tests/unit/{lib/admin-session,services/admin-guard}.test.ts`. Deps: T-M1-04. Done: `U tests/unit/lib/admin-session.test.ts tests/unit/services/admin-guard.test.ts`. AC: AC-M1-16.
- [ ] **T-M1-29 Admin session service + middleware gate** — Files: `src/server/services/admin-session.service.ts` (service client, whitelisted), `src/lib/middleware/admin-gate.ts`, `src/proxy.ts` (edit; Next 16 proxy runs on the Node runtime by default, so no `runtime` export). Deps: T-M1-28, T-M1-13. Done: `U tests/unit/middleware/admin-gate.test.ts` (add file). AC: AC-M1-14, AC-M1-16.
- [ ] **T-M1-30 Admin login** — Files: `src/server/validators/admin.schema.ts`, `src/server/services/admin-auth.service.ts`, `src/server/actions/admin.actions.ts`, `tests/unit/services/admin-auth.test.ts`. Do: role check, RATE_LIMITED, returns `mfa: enroll|challenge|done`. Deps: T-M1-28. Done: `U tests/unit/services/admin-auth.test.ts`. AC: AC-M1-14.
- [ ] **T-M1-31 MFA** — Files: `src/server/services/mfa.service.ts`, `src/server/actions/mfa.actions.ts`, `src/components/features/auth/{MfaEnroll,MfaChallenge}.tsx`, `tests/unit/services/mfa.test.ts`. Deps: T-M1-30. Done: `U tests/unit/services/mfa.test.ts`. AC: AC-M1-15.
- [ ] **T-M1-32 Admin shell + pages** — Files: `src/components/layout/AdminShell.tsx`, `src/app/admin/{layout,page}.tsx`, `src/app/admin/login/page.tsx`, `src/components/features/admin/AdminLoginForm.tsx`, `src/app/forbidden/page.tsx`, `src/lib/i18n/mn/admin.ts`. Deps: T-M1-31. Done: `npm run typecheck`. AC: AC-M1-14, AC-M1-42.
- [ ] **T-M1-33 Audit service + viewer** — Files: `src/server/services/audit.service.ts`, `src/server/db/queries/audit.ts`, `src/app/admin/audit/page.tsx`, `src/components/features/admin/AuditTable.tsx`, `tests/unit/services/audit.test.ts`. Deps: T-M1-32. Done: `U tests/unit/services/audit.test.ts`. AC: AC-M1-18.
- [ ] **T-M1-34 create-admin seed** — Files: `supabase/seed/create-admin.ts`, `tests/unit/seed/create-admin.test.ts`, `package.json` (`seed:admin`). Do: env required, idempotent, confirmed user, role admin, never prints password, prints change-password note. Deps: T-M1-04. Done: `U tests/unit/seed/create-admin.test.ts`. AC: AC-M1-17.
- [ ] **T-M1-35 Settings MFA panel** — Files: `src/components/features/auth/MfaPanel.tsx`, `src/app/(main)/settings/security/page.tsx`. Deps: T-M1-31, T-M1-23. Done: `npm run typecheck`. AC: support (optional MFA, Q22).
- [ ] **T-M1-36 E2E admin access + MFA** — Files: `tests/e2e/helpers/totp.ts`, `tests/e2e/admin-access.spec.ts`. Do: non-staff 403, anon redirect, forced TOTP enroll, AAL1 challenge, metadata `role` ignored, moderator blocked from admin-only pages. Deps: T-M1-32, T-M1-34. Done: `E tests/e2e/admin-access.spec.ts`. AC: AC-M1-13, AC-M1-14, AC-M1-15, AC-M1-42.
- [ ] **T-M1-37 Part B gate + commit** — Commit on `feat/m1-admin-basics`: `feat(admin): guard, mfa, session expiry, audit viewer, admin seed`. AC: part B.

### Part C: Growth (branch `feat/m1-growth`)

**Batch M1-K** (T-M1-38..42) seq. **Batch M1-L** (T-M1-43..45).

- [ ] **T-M1-38 Growth migrations** — Files: `supabase/migrations/<ts>_m1_{sources,source_visits,waitlist,fn_record_visit}.sql`. Deps: T-M1-04. Done: `supabase db reset && npm run db:types`. AC: support (AC-M1-23..25).
- [ ] **T-M1-39 Growth RLS tests** — Files: `tests/rls/{sources,source-visits,waitlist}.rls.test.ts`. Deps: T-M1-38. Done: `R tests/rls/sources.rls.test.ts tests/rls/source-visits.rls.test.ts tests/rls/waitlist.rls.test.ts`. AC: AC-X-01.
- [ ] **T-M1-40 Growth validators + service** — Files: `src/server/validators/growth.schema.ts`, `src/lib/ref.ts`, `src/server/services/growth.service.ts`, `src/server/db/queries/growth.ts`, `tests/unit/services/growth.test.ts`. Do: slug pattern, duplicate waitlist email returns success, rate limit 5/h per IP-hash, `createSource` audited. Deps: T-M1-38, T-M0-17. Done: `U tests/unit/services/growth.test.ts`. AC: AC-M1-23, AC-M1-21 (waitlist).
- [ ] **T-M1-41 Growth actions + visit route** — Files: `src/server/actions/growth.actions.ts`, `src/lib/origin.ts`, `src/app/api/growth/visit/route.ts`, `src/lib/i18n/mn/growth.ts`, `tests/unit/api/growth-visit.test.ts`. Do: once per cookie per source per day; Origin must equal `SITE_URL`. Deps: T-M1-40. Done: `U tests/unit/api/growth-visit.test.ts`. AC: AC-M1-25, AC-M1-21.
- [ ] **T-M1-42 Ref cookie in middleware** — Files: `src/lib/middleware/ref-cookie.ts`, `src/proxy.ts` (edit), `src/server/actions/auth.actions.ts` (edit: pass cookie as `ref_source`), `tests/unit/middleware/ref-cookie.test.ts`. Do: valid existing active slug sets a 30-day cookie; unknown or malformed sets none. Deps: T-M1-41. Done: `U tests/unit/middleware/ref-cookie.test.ts`. AC: AC-M1-24.
- [ ] **T-M1-43 Landing page** — Files: `src/app/(public)/page.tsx`, `src/components/features/growth/{LandingHero,WaitlistForm}.tsx`, `src/components/layout/Footer.tsx`. Deps: T-M1-41. Done: `npm run typecheck`. AC: AC-M1-23.
- [ ] **T-M1-44 QR route + service** — Files: `src/server/services/admin-sources.service.ts`, `src/app/api/admin/sources/[id]/qr/route.ts`, `tests/unit/api/source-qr.test.ts` (decode PNG with `jsqr`). Deps: T-M1-40, T-M1-28. Done: `U tests/unit/api/source-qr.test.ts`. AC: AC-M1-27.
- [ ] **T-M1-45 Admin sources page** — Files: `src/app/admin/sources/page.tsx`, `src/components/features/growth/{SourceForm,SourceList}.tsx`. Deps: T-M1-44, T-M1-32. Done: `npm run typecheck`. AC: AC-M1-27, AC-M1-42.

### Part D: Verification (branch `feat/m1-verification`)

**Batch M1-M** (DB, T-M1-46..50) seq. **Batch M1-N** (libs, T-M1-51..52) PAR with M. **Batch M1-O** (services/actions, T-M1-53..58) after M, N. **Batch M1-P** (UI + e2e + commit, T-M1-59..64) PAR with O after N for T-M1-59..61; T-M1-62..64 after O.

- [ ] **T-M1-46 Verification tables** — Files: `supabase/migrations/<ts>_m1_{verifications,verification_requests,id_hashes,views_verified}.sql` (unique partial index for one pending request; `verified_public` view). Deps: T-M1-04. Done: `supabase db reset`. AC: AC-M1-32, AC-M1-41.
- [ ] **T-M1-47 decide + unlock functions** — Files: `supabase/migrations/<ts>_m1_{fn_is_verified,fn_decide_verification,fn_unlock_verification}.sql`. Do: staff only, not own request, HMAC passed in, duplicate sets `flagged_duplicate` and aborts, reject increments count and locks at 3, paths nulled, audit rows. Deps: T-M1-46. Done: `supabase db reset`. AC: AC-M1-34, AC-M1-35, AC-M1-36, AC-M1-37, AC-M1-38.
- [ ] **T-M1-48 id-docs storage** — Files: `supabase/migrations/<ts>_m1_storage_id_docs.sql` (private bucket, 4 MB, mime limit, owner insert only when pending request exists, no owner select). Deps: T-M1-46. Done: `supabase db reset`. AC: AC-M1-30.
- [ ] **T-M1-49 Verification table RLS tests** — Files: `tests/rls/{verifications,verification-requests,id-hashes}.rls.test.ts`. Do: no image paths remain after a decision. Deps: T-M1-47. Done: `R tests/rls/verifications.rls.test.ts tests/rls/verification-requests.rls.test.ts tests/rls/id-hashes.rls.test.ts`. AC: AC-M1-32, AC-M1-41, AC-X-01.
- [ ] **T-M1-50 decide fn + storage RLS tests** — Files: `tests/rls/{decide-verification,storage-id-docs}.rls.test.ts`. Do: approve/reject/lock/duplicate/own-request/non-staff; owner cannot read back; other user cannot read/write. Deps: T-M1-47, T-M1-48. Done: `R tests/rls/decide-verification.rls.test.ts tests/rls/storage-id-docs.rls.test.ts`. AC: AC-M1-30, AC-M1-34..38.

- [ ] **T-M1-51 Image libs** — Files: `src/lib/{magic-bytes,image-compress}.ts`, `tests/unit/lib/magic-bytes.test.ts`. Do: JPEG/PNG/WebP signatures; canvas re-encode to 1600 px max, 1.5 MB, strips EXIF. Deps: M0. Done: `U tests/unit/lib/magic-bytes.test.ts`. AC: AC-M1-31.
- [ ] **T-M1-52 Register-number lib** — Files: `src/lib/register-number.ts` (normalize + validate), `tests/unit/lib/register-number.test.ts`. Deps: T-M0-17. Done: `U tests/unit/lib/register-number.test.ts`. AC: AC-M1-34 (support).
- [ ] **T-M1-53 Storage helper + validators** — Files: `src/server/db/storage.ts`, `src/server/validators/verification.schema.ts`, `tests/unit/validators/verification.schema.test.ts`. Do: upload, signed URL, delete; Zod rejects >4 MB, non-image, wrong magic bytes. Deps: T-M1-51. Done: `U tests/unit/validators/verification.schema.test.ts`. AC: AC-M1-31.
- [ ] **T-M1-54 Verification service** — Files: `src/server/services/verification.service.ts`, `src/server/db/queries/verification.ts`, `tests/unit/services/verification.test.ts`. Do: consent check, upload to `<uid>/<request_id>/`, submit (CONFLICT if pending, FORBIDDEN if locked, 5/day), status. Deps: T-M1-53, T-M1-47. Done: `U tests/unit/services/verification.test.ts`. AC: AC-M1-30, AC-M1-31, AC-M1-32.
- [ ] **T-M1-55 Admin verification service** — Files: `src/server/services/admin-verification.service.ts`, `tests/unit/services/admin-verification.test.ts`. Do: queue oldest first, 5-minute signed URLs with `view_id_images` audit, decide (HMAC with pepper, call function, delete objects, retry marker), unlock with reason. Deps: T-M1-54, T-M1-52. Done: `U tests/unit/services/admin-verification.test.ts`. AC: AC-M1-33, AC-M1-34, AC-M1-35, AC-M1-36, AC-M1-37.
- [ ] **T-M1-56 Verification actions + images route** — Files: `src/server/actions/verification.actions.ts`, `src/app/api/admin/verification/[id]/images/route.ts`, `tests/unit/actions/verification.test.ts`. Do: `uploadIdImage`, `submitVerification`, `decideVerification`, `unlockVerification`. Deps: T-M1-55. Done: `U tests/unit/actions/verification.test.ts`. AC: AC-M1-33, AC-M1-38.
- [ ] **T-M1-57 Purge cron + health** — Files: `src/server/services/cron-purge-id-images.service.ts`, `src/app/api/cron/purge-id-images/route.ts`, `src/app/api/health/route.ts`, `vercel.json` (crons), `tests/unit/api/cron-purge.test.ts`. Do: delete objects older than `ID_IMAGE_MAX_AGE_DAYS`, mark `expired`, 401 without bearer. Deps: T-M1-54, T-M1-20. Done: `U tests/unit/api/cron-purge.test.ts`. AC: AC-M1-39.
- [ ] **T-M1-58 Locked action state** — Files: `src/components/ui/VerifiedBadge.tsx` (text "Баталгаажсан"), `src/components/features/verification/LockedAction.tsx`, `src/lib/i18n/mn/verification.ts`. Deps: T-M0-18. Done: `npm run typecheck`. AC: AC-M1-40, AC-M1-29 (UI).

- [ ] **T-M1-59 Verify page** — Files: `src/app/(main)/verify/page.tsx`, `src/components/features/verification/{ConsentStep,IdUploadStep,StatusPanel}.tsx`. Do: all states (not started, consent, uploading, pending, approved, rejected, locked). Deps: T-M1-56, T-M1-58. Done: `npm run typecheck`. AC: AC-M1-30.
- [ ] **T-M1-60 Admin queue page** — Files: `src/app/admin/verification/page.tsx`, `src/components/features/admin/VerificationQueue.tsx`, `src/lib/sla.ts`, `tests/unit/lib/sla.test.ts`. Do: oldest first, age shown, over 48 h highlighted. Deps: T-M1-56, T-M1-32. Done: `U tests/unit/lib/sla.test.ts`. AC: AC-M1-43.
- [ ] **T-M1-61 Admin review page** — Files: `src/app/admin/verification/[id]/page.tsx`, `src/components/features/admin/{ImageCompare,DecisionForm}.tsx`. Do: side-by-side zoom, register-number field, reason code; states loading, expired, already decided. Deps: T-M1-60. Done: `npm run typecheck`. AC: AC-M1-33.
- [ ] **T-M1-62 E2E verification** — Files: `tests/e2e/verification.spec.ts`. Do: upload, approve, reject then resubmit, third rejection locks, admin unlock, duplicate number, reviewer own request. Deps: T-M1-59, T-M1-61. Done: `E tests/e2e/verification.spec.ts`. AC: AC-M1-33..38, AC-M1-43.
- [ ] **T-M1-63 Plain-number leak test + log capture** — Files: `tests/rls/no-plain-register-number.rls.test.ts`, `tests/e2e/helpers/log-capture.ts`. Do: search every table and captured logs for the plain value. Deps: T-M1-62. Done: `R tests/rls/no-plain-register-number.rls.test.ts`. AC: AC-M1-34, AC-X-04 (start).
- [ ] **T-M1-64 Part D commit** — Commit on `feat/m1-verification`: `feat(verification): id upload, review queue, hmac, purge cron`. AC: part D.

### Part E: Stats (branch `feat/m1-stats`)

**Batch M1-Q** (T-M1-65..67).

- [ ] **T-M1-65 Stats views + service + route** — Files: `supabase/migrations/<ts>_m1_views_stats.sql` (`sources_public`, `stats_public`, min-3 rule, demo excluded), `src/server/services/stats.service.ts`, `src/app/api/stats/route.ts`, `tests/rls/stats-public.rls.test.ts`. Deps: T-M1-46, T-M1-38. Done: `R tests/rls/stats-public.rls.test.ts`. AC: AC-M1-26.
- [ ] **T-M1-66 Stats page** — Files: `src/hooks/useStats.ts` (10 s polling), `src/components/features/growth/StatsPanel.tsx`, `src/app/(public)/stats/page.tsx`. Deps: T-M1-65. Done: `npm run typecheck`. AC: AC-M1-26.
- [ ] **T-M1-67 E2E scan flow + M1 gate** — Files: `tests/e2e/growth-scan.spec.ts`. Do: open `/?ref=<slug>`, waitlist, register, `/stats` counts. Then `GATE && R tests/rls && E tests/e2e`. Commit: `feat(m1): growth stats and e2e scan flow`; squash-merge all M1 branches into `main`. Deps: T-M1-66, T-M1-45. Done: `E tests/e2e/growth-scan.spec.ts`. AC: AC-M1-28.

---

## M2 Main network, reports, admin dashboard (branches per part)

Local Supabase only until BLOCKER-A.

### Part A: Social DB and RLS tests (branch `feat/m2-db`)

**Batch M2-A** (T-M2-01..05) seq. **Batch M2-B** (T-M2-06..09) seq after A. **Batch M2-C** (T-M2-10..15 tests) after B. T-M2-16 closes. Libs and validators (Part B, batch M2-D) run PAR with A..C.

- [ ] **T-M2-01 follows, blocks, mutes** — Files: `supabase/migrations/<ts>_m2_{follows,blocks,mutes,fn_blocked}.sql` (`is_blocked_between`, block removes follows). Deps: M1. Done: `supabase db reset`. AC: AC-M2-14, AC-M2-15, AC-M2-16.
- [ ] **T-M2-02 categories, businesses, products** — Files: `supabase/migrations/<ts>_m2_{categories,businesses,business_products,trg_business_limit}.sql`. Deps: T-M2-01. Done: `supabase db reset`. AC: AC-M2-02, AC-M2-03, AC-M2-30 (DB).
- [ ] **T-M2-03 posts, images, hashtags** — Files: `supabase/migrations/<ts>_m2_{posts,post_images,hashtags,trg_posts}.sql` (repost visible check, 4 images, hashtag extraction). Deps: T-M2-01. Done: `supabase db reset`. AC: AC-M2-04, AC-M2-05, AC-M2-08, AC-M2-09.
- [ ] **T-M2-04 comments, likes, counters** — Files: `supabase/migrations/<ts>_m2_{comments,likes,trg_counters}.sql` (reply depth trigger, unique likes). Deps: T-M2-03. Done: `supabase db reset`. AC: AC-M2-06, AC-M2-07.
- [ ] **T-M2-05 feed_page + search + indexes** — Files: `supabase/migrations/<ts>_m2_{fn_feed_page,idx_search,fn_search}.sql` (tier then `created_at` then id; no count in order; trigram, security invoker). Deps: T-M2-04, T-M2-02. Done: `supabase db reset`. AC: AC-M2-10, AC-M2-11, AC-M2-13, AC-X-06.
- [ ] **T-M2-06 conversations, messages** — Files: `supabase/migrations/<ts>_m2_{conversations,messages,fn_open_conversation}.sql` (verified, 16+, main, not blocked, under-18 follow rule; realtime publication). Deps: T-M2-01. Done: `supabase db reset`. AC: AC-M2-22, AC-M2-23, AC-M2-24, AC-M2-26.
- [ ] **T-M2-07 notifications** — Files: `supabase/migrations/<ts>_m2_{notifications,trg_notify}.sql` (follow, like, comment, reply, repost, mention, message; mute-aware; realtime). Deps: T-M2-04, T-M2-06. Done: `supabase db reset`. AC: AC-M2-16, AC-M2-17.
- [ ] **T-M2-08 reports + moderation** — Files: `supabase/migrations/<ts>_m2_{reports,moderation_actions,fn_moderate_content,fn_decide_report}.sql` (urgent trigger for teen targets and `minor_safety`, snapshot of last 20 messages, audit). Deps: T-M2-06. Done: `supabase db reset`. AC: AC-M2-19, AC-M2-20, AC-M2-21, AC-M2-25.
- [ ] **T-M2-09 Storage buckets** — Files: `supabase/migrations/<ts>_m2_{storage_avatars,storage_media_public,storage_dm_media}.sql`. Deps: T-M2-06. Done: `supabase db reset && npm run db:types`. AC: AC-M2-04, AC-M2-23 (storage).

- [ ] **T-M2-10 Graph RLS tests** — Files: `tests/rls/{follows,blocks,mutes}.rls.test.ts`. Do: both-direction block, self-follow, follow of non-main user, mute invisible to muted. Deps: T-M2-01. Done: `R tests/rls/follows.rls.test.ts tests/rls/blocks.rls.test.ts tests/rls/mutes.rls.test.ts`. AC: AC-M2-14, AC-M2-15, AC-M2-16.
- [ ] **T-M2-11 Profile + business RLS tests** — Files: `tests/rls/{profiles-update,businesses,business-products}.rls.test.ts`. Do: others cannot edit, handle immutable, 4th business rejected, unverified rejected. Deps: T-M2-02. Done: `R tests/rls/profiles-update.rls.test.ts tests/rls/businesses.rls.test.ts tests/rls/business-products.rls.test.ts`. AC: AC-M2-01, AC-M2-02, AC-M2-03.
- [ ] **T-M2-12 Posts/comments/likes RLS tests** — Files: `tests/rls/{posts,comments,likes}.rls.test.ts`. Do: unverified insert denied for each table, 5th image, 2001 chars, reply to reply, double like, repost of hidden. Deps: T-M2-04. Done: `R tests/rls/posts.rls.test.ts tests/rls/comments.rls.test.ts tests/rls/likes.rls.test.ts`. AC: AC-M1-29, AC-M2-04, AC-M2-06, AC-M2-07, AC-M2-08.
- [ ] **T-M2-13 Feed + search tests** — Files: `tests/rls/{feed-page,search}.rls.test.ts`. Do: 50 posts, no gaps or duplicates, followed first, viral non-followed post, one-letter typo match, blocked and removed excluded. Deps: T-M2-05. Done: `R tests/rls/feed-page.rls.test.ts tests/rls/search.rls.test.ts`. AC: AC-M2-10, AC-M2-11, AC-M2-13.
- [ ] **T-M2-14 DM + notification RLS tests** — Files: `tests/rls/{conversations,messages,notifications}.rls.test.ts`. Do: matrix across all 7 roles, 16-17 follow rule, teen and unverified denied, staff and parent cannot select. Deps: T-M2-07. Done: `R tests/rls/conversations.rls.test.ts tests/rls/messages.rls.test.ts tests/rls/notifications.rls.test.ts`. AC: AC-M2-17, AC-M2-22, AC-M2-24, AC-M2-26.
- [ ] **T-M2-15 Reports + storage RLS tests** — Files: `tests/rls/{reports,moderation,storage-public}.rls.test.ts`. Deps: T-M2-09. Done: `R tests/rls/reports.rls.test.ts tests/rls/moderation.rls.test.ts tests/rls/storage-public.rls.test.ts`. AC: AC-M2-19, AC-M2-20, AC-M2-21, AC-X-01.
- [ ] **T-M2-16 anonymize_user v2 + test + part commit** — Files: `supabase/migrations/<ts>_m2_fn_anonymize_v2.sql` (tombstones posts, comments, messages; deletes follows, likes, notifications), `tests/rls/anonymize-m2.rls.test.ts`. Commit on `feat/m2-db`: `feat(m2): network tables, policies, rls tests`. Deps: T-M2-15. Done: `R tests/rls`. AC: AC-M1-20 (extended).

### Part B: Libs, validators, services (branch `feat/m2-backend`)

**Batch M2-D** (T-M2-17..21) PAR with Part A. **Batch M2-E** (services, T-M2-22..27) after A and D. **Batch M2-F** (T-M2-28..31) after E. **Batch M2-G** (actions + routes, T-M2-32..37) after F.

- [ ] **T-M2-17 Cursor, pagination, money** — Files: `src/lib/{cursor,money}.ts`, `src/server/validators/pagination.schema.ts`, `tests/unit/lib/{cursor,money}.test.ts`. Do: base64url JSON, limit clamp 10-20 default 15, ₮ with thousands separators. Deps: M0. Done: `U tests/unit/lib/cursor.test.ts tests/unit/lib/money.test.ts`. AC: AC-M2-11, AC-M2-03, AC-M2-32.
- [ ] **T-M2-18 Hashtags + linkify** — Files: `src/lib/{hashtags,linkify}.ts`, `tests/unit/lib/{hashtags,linkify}.test.ts`. Do: unicode and Cyrillic, max 30 chars; allowlisted links with `rel="nofollow noopener noreferrer ugc"`. Deps: M0. Done: `U tests/unit/lib/hashtags.test.ts tests/unit/lib/linkify.test.ts`. AC: AC-M2-09, AC-M2-28.
- [ ] **T-M2-19 Validators A** — Files: `src/server/validators/{posts,comments,social}.schema.ts`, `tests/unit/validators/posts.schema.test.ts`. Deps: T-M2-17. Done: `U tests/unit/validators/posts.schema.test.ts`. AC: AC-M2-04, AC-M2-06.
- [ ] **T-M2-20 Validators B** — Files: `src/server/validators/{profile,business,messages,reports}.schema.ts`, `tests/unit/validators/business.schema.test.ts`. Deps: T-M2-17. Done: `U tests/unit/validators/business.schema.test.ts`. AC: AC-M2-01, AC-M2-02, AC-M2-19.
- [ ] **T-M2-21 Types + i18n** — Files: `src/types/{post,comment,message,notification,business,report}.ts`, `src/lib/i18n/mn/{feed,profile,dm,reports}.ts`. Deps: M0. Done: `npm run typecheck`. AC: support.

- [ ] **T-M2-22 Uploads service + action** — Files: `src/server/services/uploads.service.ts`, `src/server/actions/uploads.actions.ts`, `tests/unit/services/uploads.test.ts`. Do: avatar/post/dm/product kinds, size, mime, magic bytes, path rules, one image per call. Deps: T-M1-53, T-M2-09. Done: `U tests/unit/services/uploads.test.ts`. AC: AC-M2-04, AC-M1-31.
- [ ] **T-M2-23 Profile service + actions** — Files: `src/server/services/profiles.service.ts`, `src/server/actions/profile.actions.ts`, `tests/unit/services/profiles.test.ts`. Deps: T-M2-20, T-M1-10. Done: `U tests/unit/services/profiles.test.ts`. AC: AC-M2-01.
- [ ] **T-M2-24 Posts service** — Files: `src/server/services/posts.service.ts`, `src/server/db/queries/posts.ts`, `tests/unit/services/posts.test.ts`. Do: NOT_VERIFIED, 15-min edit window, soft delete, repost rule, kinds. Deps: T-M2-19, T-M2-03. Done: `U tests/unit/services/posts.test.ts`. AC: AC-M2-04, AC-M2-05, AC-M2-08, AC-M1-29.
- [ ] **T-M2-25 Comments + likes services** — Files: `src/server/services/{comments,likes}.service.ts`, `src/server/db/queries/comments.ts`, `tests/unit/services/{comments,likes}.test.ts`. Deps: T-M2-19, T-M2-04. Done: `U tests/unit/services/comments.test.ts tests/unit/services/likes.test.ts`. AC: AC-M2-06, AC-M2-07, AC-M1-29.
- [ ] **T-M2-26 Social + business services** — Files: `src/server/services/{follows,blocks,businesses}.service.ts`, `tests/unit/services/{follows,businesses}.test.ts`. Deps: T-M2-20, T-M2-10. Done: `U tests/unit/services/follows.test.ts tests/unit/services/businesses.test.ts`. AC: AC-M2-02, AC-M2-03, AC-M2-14, AC-M2-15, AC-M2-16.
- [ ] **T-M2-27 Messages service** — Files: `src/server/services/{messages,conversations}.service.ts`, `src/server/db/queries/messages.ts`, `tests/unit/services/messages.test.ts`. Deps: T-M2-20, T-M2-06. Done: `U tests/unit/services/messages.test.ts`. AC: AC-M2-22, AC-M2-23, AC-M2-26.

- [ ] **T-M2-28 Feed + search services** — Files: `src/server/services/{feed,search}.service.ts`, `src/server/db/queries/feed.ts`, `tests/unit/services/{feed,search}.test.ts`. Deps: T-M2-24, T-M2-05. Done: `U tests/unit/services/feed.test.ts tests/unit/services/search.test.ts`. AC: AC-M2-10, AC-M2-11, AC-M2-13.
- [ ] **T-M2-29 Notifications service** — Files: `src/server/services/notifications.service.ts`, `src/server/db/queries/notifications.ts`, `tests/unit/services/notifications.test.ts`. Deps: T-M2-07. Done: `U tests/unit/services/notifications.test.ts`. AC: AC-M2-17.
- [ ] **T-M2-30 Reports service** — Files: `src/server/services/reports.service.ts`, `src/server/db/queries/reports.ts`, `tests/unit/services/reports.test.ts`. Do: reason required, 10/h, own-status view. Deps: T-M2-20, T-M2-08. Done: `U tests/unit/services/reports.test.ts`. AC: AC-M2-19, AC-M2-25.
- [ ] **T-M2-31 Directory service** — Files: `src/server/services/directory.service.ts`, `tests/unit/services/directory.test.ts`. Deps: T-M2-26. Done: `U tests/unit/services/directory.test.ts`. AC: AC-M2-18.

- [ ] **T-M2-32 Post/comment actions** — Files: `src/server/actions/{posts,posts-comments,likes}.actions.ts`. Do: rate limits 20/h posts and 60/h comments. Deps: T-M2-24, T-M2-25. Done: `npm run typecheck`. AC: AC-M2-27, AC-M1-29.
- [ ] **T-M2-33 Social + business actions** — Files: `src/server/actions/{social,business}.actions.ts`. Deps: T-M2-26. Done: `npm run typecheck`. AC: AC-M2-14, AC-M2-02.
- [ ] **T-M2-34 Messages, notifications, reports actions** — Files: `src/server/actions/{messages,notifications,reports}.actions.ts`. Do: 30/min messages, 10/h reports. Deps: T-M2-27, T-M2-29, T-M2-30. Done: `npm run typecheck`. AC: AC-M2-27, AC-M2-26.
- [ ] **T-M2-35 Rate-limit table test** — Files: `tests/unit/actions/rate-limits.test.ts` (parameterized: post, comment, message, report). Deps: T-M2-32, T-M2-34. Done: `U tests/unit/actions/rate-limits.test.ts`. AC: AC-M2-27.
- [ ] **T-M2-36 Routes A** — Files: `src/app/api/{feed,comments,search}/route.ts`, `src/lib/api-client.ts`, `tests/unit/api/routes-a.test.ts`. Deps: T-M2-28, T-M2-25. Done: `U tests/unit/api/routes-a.test.ts`. AC: AC-M2-11, AC-M2-13.
- [ ] **T-M2-37 Routes B + cursor contract test** — Files: `src/app/api/{messages,notifications,directory}/route.ts`, `tests/unit/api/cursor-contract.test.ts` (grep: all list routes use `lib/cursor`). Deps: T-M2-27, T-M2-29, T-M2-31. Done: `U tests/unit/api/cursor-contract.test.ts`. AC: AC-M2-18, AC-M2-32.

### Part C: Hooks and UI (branch `feat/m2-ui`)

**Batch M2-H** (T-M2-38..42) after G. **Batch M2-I** (T-M2-43..47). **Batch M2-J** (T-M2-48..53). **Batch M2-K** (T-M2-54..58 e2e).

- [ ] **T-M2-38 Realtime + infinite hooks** — Files: `src/lib/realtime.ts`, `src/hooks/{useInfiniteList,useRealtimeNotifications}.ts`, `tests/unit/hooks/useInfiniteList.test.ts`. Deps: T-M2-37. Done: `U tests/unit/hooks/useInfiniteList.test.ts`. AC: AC-M2-32, AC-M2-17.
- [ ] **T-M2-39 Feature hooks** — Files: `src/hooks/{useFeed,useMessages,useToggleLike,usePullToRefresh}.ts`. Deps: T-M2-38. Done: `npm run typecheck`. AC: AC-M2-12, AC-M2-23.
- [ ] **T-M2-40 Scroll UI** — Files: `src/components/ui/{PullToRefresh,InfiniteSentinel,CaughtUp}.tsx`. Deps: T-M2-39. Done: `npm run typecheck`. AC: AC-M2-12.
- [ ] **T-M2-41 Post card** — Files: `src/components/features/feed/{PostCard,PostBody,PostImages,PostActions}.tsx`. Do: text-only rendering via `linkify`, badge next to name. Deps: T-M2-18, T-M1-58. Done: `npm run typecheck`. AC: AC-M2-28, AC-M1-40.
- [ ] **T-M2-42 Post menu + repost + kind tag** — Files: `src/components/features/feed/{PostMenu,RepostBox,PostKindTag}.tsx`. Deps: T-M2-41. Done: `npm run typecheck`. AC: AC-M2-05, AC-M2-08.
- [ ] **T-M2-43 Composer** — Files: `src/components/features/feed/{PostComposer,ImagePicker}.tsx`. Do: 4 images with previews, counter, disabled with reason if unverified. Deps: T-M2-39, T-M1-58. Done: `npm run typecheck`. AC: AC-M2-04.
- [ ] **T-M2-44 Feed page + main layout** — Files: `src/app/(main)/{layout.tsx,feed/page.tsx,feed/loading.tsx}`, `src/components/features/feed/FeedList.tsx`. Deps: T-M2-40, T-M2-43. Done: `npm run typecheck`. AC: AC-M2-12.
- [ ] **T-M2-45 Comments UI** — Files: `src/components/features/comments/{CommentList,CommentItem,CommentForm}.tsx`. Deps: T-M2-41. Done: `npm run typecheck`. AC: AC-M2-06.
- [ ] **T-M2-46 Profile page** — Files: `src/app/(main)/u/[handle]/page.tsx`, `src/components/features/profile/{ProfileHeader,ProfileTabs,EditProfileForm}.tsx`. Deps: T-M2-23, T-M2-41. Done: `npm run typecheck`. AC: AC-M2-01, AC-M1-40.
- [ ] **T-M2-47 Business pages** — Files: `src/app/(main)/b/{[id]/page.tsx,new/page.tsx}`, `src/components/features/directory/{BusinessForm,ProductList,ProductForm}.tsx`. Deps: T-M2-33. Done: `npm run typecheck`. AC: AC-M2-02, AC-M2-03.
- [ ] **T-M2-48 Directory page** — Files: `src/app/(main)/directory/page.tsx`, `src/components/features/directory/{DirectoryFilters,BusinessCard}.tsx`. Deps: T-M2-47. Done: `npm run typecheck`. AC: AC-M2-18.
- [ ] **T-M2-49 Search page** — Files: `src/app/(main)/search/page.tsx`, `src/components/features/feed/{SearchTabs,SearchResults}.tsx`. Deps: T-M2-40, T-M2-36. Done: `npm run typecheck`. AC: AC-M2-13, AC-M2-05.
- [ ] **T-M2-50 Chat components** — Files: `src/components/features/dm/{ConversationList,ChatView,MessageBubble,MessageComposer,ChatMenu}.tsx`. Deps: T-M2-39. Done: `npm run typecheck`. AC: AC-M2-23, AC-M2-25.
- [ ] **T-M2-51 Messages pages** — Files: `src/app/(main)/messages/{page.tsx,[id]/page.tsx}`, `src/components/features/dm/ChatStates.tsx`. Do: empty, loading, sending, failed retry, blocked, recipient unverified. Deps: T-M2-50, T-M2-34. Done: `npm run typecheck`. AC: AC-M2-23, AC-M2-26.
- [ ] **T-M2-52 Notifications page + bell** — Files: `src/app/(main)/notifications/page.tsx`, `src/components/features/notifications/{NotificationList,NotificationBell}.tsx`, `src/components/layout/Header.tsx` (edit). Deps: T-M2-38. Done: `npm run typecheck`. AC: AC-M2-17.
- [ ] **T-M2-53 Privacy page + report dialog** — Files: `src/app/(main)/settings/privacy/page.tsx`, `src/components/features/profile/BlockedMutedLists.tsx`, `src/components/features/feed/ReportDialog.tsx`. Deps: T-M2-34, T-M2-33. Done: `npm run typecheck`. AC: AC-M2-15, AC-M2-16, AC-M2-19.

- [ ] **T-M2-54 E2E feed scroll** — Files: `tests/e2e/feed-scroll.spec.ts`. Do: 50 posts, 15 per page, skeleton, caught up, touch pull-to-refresh. Deps: T-M2-44. Done: `E tests/e2e/feed-scroll.spec.ts`. AC: AC-M2-11, AC-M2-12.
- [ ] **T-M2-55 E2E post, comment, like, XSS** — Files: `tests/e2e/posts.spec.ts`. Do: kinds, hashtag link, repost, `<script>` shown literally. Deps: T-M2-45, T-M2-42. Done: `E tests/e2e/posts.spec.ts`. AC: AC-M2-04..09, AC-M2-28, AC-M1-29.
- [ ] **T-M2-56 E2E DM** — Files: `tests/e2e/dm.spec.ts`. Do: two browsers, delivery under 3 s, image, seen mark, block disables composer, report snapshot. Deps: T-M2-51. Done: `E tests/e2e/dm.spec.ts`. AC: AC-M2-23, AC-M2-25, AC-M2-26.
- [ ] **T-M2-57 E2E notifications, block, mute** — Files: `tests/e2e/social.spec.ts`. Deps: T-M2-52, T-M2-53. Done: `E tests/e2e/social.spec.ts`. AC: AC-M2-14..17.
- [ ] **T-M2-58 E2E search, directory, report + part commit** — Files: `tests/e2e/search-report.spec.ts`. Commit on `feat/m2-ui`: `feat(m2): feed, profiles, businesses, search, dm, notifications`. Deps: T-M2-49, T-M2-48. Done: `E tests/e2e/search-report.spec.ts`. AC: AC-M2-13, AC-M2-18, AC-M2-19.

### Part D: Admin dashboard (branch `feat/m2-admin`)

**Batch M2-L** (T-M2-59..64). **Batch M2-M** (T-M2-65..70).

- [ ] **T-M2-59 Admin users service** — Files: `src/server/services/admin-users.service.ts`, `src/server/db/queries/admin-users.ts`, `tests/unit/services/admin-users.test.ts`. Do: search by handle/name/email, role change (admin only, not self), suspend/ban/unban, audited. Deps: T-M1-33. Done: `U tests/unit/services/admin-users.test.ts`. AC: AC-M2-29, AC-M1-18.
- [ ] **T-M2-60 Admin reports service** — Files: `src/server/services/admin-reports.service.ts`, `tests/unit/services/admin-reports.test.ts`. Do: queue priority then age, decide with reason, hide/remove, notify. Deps: T-M2-30. Done: `U tests/unit/services/admin-reports.test.ts`. AC: AC-M2-20, AC-M2-21.
- [ ] **T-M2-61 Admin actions** — Files: `src/server/actions/admin-users.actions.ts`, `src/server/actions/admin-content.actions.ts` (`decideReport`, `upsertCategory`), `src/server/services/admin-categories.service.ts`. Deps: T-M2-59, T-M2-60. Done: `npm run typecheck`. AC: AC-M2-29, AC-M2-30, AC-M1-18.
- [ ] **T-M2-62 Sanction enforcement** — Files: `supabase/migrations/<ts>_m2_sanction_policies.sql` (banned content hidden, `is_active` in write policies), `src/server/services/auth-login.service.ts` (edit: ban reason), `tests/rls/sanctions.rls.test.ts`. Deps: T-M2-61. Done: `R tests/rls/sanctions.rls.test.ts`. AC: AC-M2-29.
- [ ] **T-M2-63 Metrics function** — Files: `supabase/migrations/<ts>_m2_fn_admin_metrics.sql`, `tests/rls/admin-metrics.rls.test.ts` (fixtures; demo excluded; D1, D7). Deps: T-M1-03. Done: `R tests/rls/admin-metrics.rls.test.ts`. AC: AC-M2-31.
- [ ] **T-M2-64 Metrics service** — Files: `src/server/services/admin-metrics.service.ts`, `tests/unit/services/admin-metrics.test.ts`. Deps: T-M2-63. Done: `U tests/unit/services/admin-metrics.test.ts`. AC: AC-M2-31.
- [ ] **T-M2-65 Reports pages** — Files: `src/app/admin/reports/page.tsx`, `src/components/features/admin/{ReportQueue,ReportDecisionForm}.tsx`. Do: 12 h SLA breach for urgent. Deps: T-M2-61, T-M1-60. Done: `npm run typecheck`. AC: AC-M2-19, AC-M2-20, AC-M2-21.
- [ ] **T-M2-66 Users pages** — Files: `src/app/admin/users/{page.tsx,[id]/page.tsx}`, `src/components/features/admin/{UserSearch,UserActions}.tsx`. Deps: T-M2-61. Done: `npm run typecheck`. AC: AC-M2-29.
- [ ] **T-M2-67 Categories page** — Files: `src/app/admin/categories/page.tsx`, `src/components/features/admin/CategoryEditor.tsx`. Deps: T-M2-61. Done: `npm run typecheck`. AC: AC-M2-30.
- [ ] **T-M2-68 Dashboard** — Files: `src/app/admin/page.tsx` (edit), `src/components/features/admin/{MetricCard,SourceTable,QueueAges}.tsx`. Do: definition tooltips. Deps: T-M2-64. Done: `npm run typecheck`. AC: AC-M2-31.
- [ ] **T-M2-69 E2E admin** — Files: `tests/e2e/admin-ops.spec.ts`. Do: report decision, user ban then login blocked with reason, category deactivate, moderator limits. Deps: T-M2-65..68. Done: `E tests/e2e/admin-ops.spec.ts`. AC: AC-M2-21, AC-M2-29, AC-M2-30.
- [ ] **T-M2-70 M2 local gate + commit** — Do: `GATE && R tests/rls && E tests/e2e`, axe on feed, profile, messages. Commit: `feat(m2): admin dashboard, moderation, user management`; squash-merge M2 branches. **Reached cut line locally (M0-M2).** AC: all AC-M2 verified.

### BLOCKER-A: needs user keys/accounts (cloud steps)

STOP. Ask the user for the Supabase project, Vercel and Resend items listed in section 0. Resume only with keys.

- [ ] **T-M2-C1 Link cloud project + push** — Files: `docs/deploy.md` (start). Do: `supabase link`, `supabase db push`, check extensions (pg_cron, pg_trgm), buckets, Realtime tables, flags. Deps: BLOCKER-A. Done: `supabase db diff` shows no drift. AC: AC-M0-03 (cloud).
- [ ] **T-M2-C2 SMTP + auth settings** — Do: Resend SMTP in Supabase Auth, site URL, redirect URLs, confirm-email on. Done: signup mail arrives. AC: AC-M1-01 (cloud).
- [ ] **T-M2-C3 Vercel deploy** — Files: `vercel.json` (edit crons), `docs/deploy.md`. Do: create project, set env vars (overview 4.5), deploy preview. Done: `curl <url>/api/health` returns `status:'up'`. AC: AC-M1-39 (cron deployed).
- [ ] **T-M2-C4 Cloud admin + smoke** — Do: `npm run seed:admin` against cloud, `E tests/e2e --grep @smoke` with `BASE_URL` set. Commit: `chore(deploy): cloud link, smtp, first vercel deploy`. AC: AC-M1-17 (cloud).
