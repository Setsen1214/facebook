# 02 - Spec (overview): Mongolian verified-identity social network

Status: STEP 2 output. Waiting for "spec approved".
Companion files: `02-spec-data.md` (data model, RLS, SQL functions, storage) and `02-spec-features.md` (per-milestone features, contracts, acceptance criteria).
Working name: held in `APP_NAME` in `src/config/site.ts`. Current placeholder value: "Бодит". TODO: team picks the final name and checks trademark and domain. Never use "Facebook" or any real brand in code, copy, seed data or docs.

## 0. Review of the brainstorm (gaps, contradictions, assumptions)

Contradictions and gaps found. Each has a resolution that this spec applies. The user's blanket approval covers the Q1-Q33 defaults, but these items were not asked, so they are listed for visibility in section 8.

| # | Finding | Resolution in this spec |
|---|---|---|
| R1 | Brief: "unverified users cannot post". Teens (Q16) never upload an ID, so they would never be verified. | Teens are gated by parent approval, not ID verification. The "verified" gate applies to the Main network only. |
| R2 | Brief: parent is "verified 16+". A 16-year-old parent is not meaningful, and a 16-17 parent could be a peer. | Parent must be ID-verified AND declare birthdate making them 18+. Flagged as OI-1. |
| R3 | A teen turning 16 becomes Main but is not ID-verified, so cannot post, comment, DM or sell. | Promoted account lands in Main as unverified with a banner to start verification. Teen friends carry over as follows (see AC-M5-18). |
| R4 | "Friends carry over at 16" is undefined when a friend is still 13-15. | Friendship is converted to a mutual follow only when both sides are in Main. Pending conversions are stored and executed by `promote_teens()` for the later teen. |
| R5 | Brief: 16-17 are legal minors yet share the Main network with adults. Rule "no adult may contact a teen" covers only 13-15. | Kept as the brief states. Mitigation: 16-17 users get DMs only from users they follow or who follow them (Main DM rule, AC-M2-22). Flagged OI-2 for legal review. |
| R6 | Brief rate limit "5 failed logins per account/IP" cannot use Supabase Auth limits. | All password logins go through a Server Action that calls `check_rate_limit` first. The browser never calls `signInWithPassword` directly. |
| R7 | Cron: `pg_cron` can run SQL but cannot delete storage blobs (deleting `storage.objects` rows leaves files). | `promote_teens`, rate-limit cleanup and metrics rollups run in `pg_cron`. Anything touching Storage (ID image purge, anonymization of media) runs from Vercel Cron route handlers with `CRON_SECRET`. |
| R8 | Brief says "ID number stored as HMAC" but not who types it. Images are deleted at decision. | The reviewer types the register number at approval. The server HMACs it and stores only the HMAC. The user never types it (data minimization). Duplicate HMAC blocks approval and flags the request. |
| R9 | `?ref` cookie and Vercel Analytics are tracking, which PDPL consent may cover. | Ref cookie is first-party, 30 days, no personal data, disclosed in the privacy text. Vercel Analytics is listed in the cross-border consent. |
| R10 | Public `/stats` shows per-source counts. Small counts could identify people. | Show counts only; hide sources with fewer than 3 entries as "other". |
| R11 | "Browse" for unverified users: the brief does not say if Main is visible to logged-out visitors. | Assumed: Main content needs a login (any email-confirmed account). Public pages: landing, `/stats`, `/scam-check`, waitlist. |
| R12 | Teen "no strangers": how teens find each other is undefined. | Teens find each other only inside teen groups or by exact teen handle code. A friend request needs acceptance. Flagged OI-3. |
| R13 | Feature flag off but a 13-15 user tries to register. | Registration for 13-15 is rejected with a "coming soon" message, no account created, no data stored. |
| R14 | Account delete versus retained records (scam reports, reviews, audit logs). | Delete = deactivate now, anonymize within 30 days. Records keep a tombstone profile. See AC-M1-20. |
| R15 | Moderator MFA is required, but the first admin is made by a script. | Admin created with a temporary password. First login forces TOTP enrolment and password change before any other page. |
| R16 | Reviewer could verify themselves or a friend. | A reviewer cannot decide their own request (DB check). |
| R17 | Feed "followed first, then newest" with cursor paging: followed status changes between pages. | Cursor is `(tier, created_at, id)`. Tier is computed in SQL function `feed_page`. Small drift between pages is accepted. |
| R18 | Vercel request body limit is 4.5 MB, Server Action default 1 MB. | One image per Server Action call, client compresses to at most 1600 px and 1.5 MB, `bodySizeLimit` set to `4mb`. |
| R19 | Demo users and real emails. | Demo accounts use `@demo.invalid` emails and unusable random passwords. They cannot log in. |
| R20 | Teen parent-link impersonation: one person can create a "parent" account. | Parent must be ID-verified (human review). Max 5 teens per parent. Moderators sample-check links (AC-M5-07). |
| R21 | Consent texts and retention periods are legal content not yet written. | Keys and versions are specified; wording is a TODO owned by legal review (OI-4). |

## 1. Goals and non-goals

### Goals
1. Ship a deployable Mongolian-language social network where each account is one real, ID-verified person (pseudonyms allowed).
2. Meet the PDPL requirements: explicit logged consents, minimum data, ID images deleted at decision, cross-border consent, export and delete.
3. Enforce age separation in the database (RLS and constraints), not only in the UI.
4. Deliver in milestones M0-M6, each deployable. By 2027-02-11: parts 1-4 and 8 work end to end. Parts 5-7 may be beta.
5. Every acceptance criterion in `02-spec-features.md` is testable.

### Non-goals (v1)
- No ads system, no political ads, no party nudging, no engagement-based ranking.
- No payments or escrow. No phone numbers on accounts.
- No email, SMS or push notifications beyond auth emails and the parent-link email. In-app and realtime only.
- No languages other than Mongolian (structure is i18n-ready).
- No native apps. No video. No group chats. No public teen launch before legal review.
- No live-ID or face matching. Verification is human review.
- No ML moderation. No third-party rate-limit service.

## 2. Users and user stories

Roles: visitor, user (13-15 teen), user (16+ Main, unverified or verified), parent (verified Main user linked to a teen), outlet member, moderator, admin.

- Visitor: sees landing in Mongolian, joins waitlist, reads `/stats`, searches Scam check.
- New user: registers with birthdate and consents, confirms email, is routed by age.
- Unverified user: browses, starts verification, sees why actions are locked.
- Verified user: posts, comments, follows, DMs, sells, invites up to 5 people.
- Business owner: owns up to 3 business profiles with products and a contact button.
- Buyer and seller: contact by DM, confirm a deal, review each other, check scam reports.
- Teen: needs parent approval, then posts, joins groups, chats with accepted friends.
- Parent: links and approves a teen, attests birthdate, manages privacy and friends, cannot read DMs.
- Outlet member: publishes articles with sources and records corrections.
- Moderator: works the queues (verification, reports, scam, teen, outlets), decides with a reason.
- Admin: moderator powers plus roles, bans, categories, sources, QR codes, dashboard.

## 3. Decisions (Q1-Q33 and approach)

All defaults accepted by the user ("go with your recommendation, all of it").

| ID | Decision |
|---|---|
| Approach | A2 staged milestones M0-M6; B1 hybrid (Server Actions as thin adapters in `src/server/actions/`, services + db per STRUCTURE.md, `app/api` only where HTTP is needed); C1 Postgres rate limits; D pg_cron daily `promote_teens()` plus a check at login. |
| Q1 | Demo date 2027-02-11 (10 weeks from 2026-12-03). Parts 1-4 and 8 required. Parts 5-7 may be beta. |
| Q2 | No name picked. `APP_NAME` constant in `src/config/site.ts`, placeholder "Бодит". TODO: final name. Domain `*.vercel.app` until a `.mn` domain exists. |
| Q3 | Roles: A auth, verification, admin. B feed, DMs, notifications. C marketplace, news. D teen, growth, seed, tests. |
| Q4 | Hybrid Server Actions + STRUCTURE.md: yes. |
| Q5 | 100-line rule: TS/TSX only, under 100 non-blank lines. Generated `database.types.ts` excluded. SQL split per table/policy group, each file under 100 lines. i18n split per feature in `src/lib/i18n/mn/`. |
| Q6 | Docs only in `docs/claude/`. |
| Q7 | Org repo, protected `main`, 1 review plus green CI, squash merge, feature branches `feat/<part>-<topic>`. |
| Q8 | CI on every PR: lint, typecheck, Vitest, RLS tests, Playwright smoke subset. Nightly full Playwright. |
| Q9 | Supabase region Seoul `ap-northeast-2`. |
| Q10 | Free tiers during class. Vercel Pro and Supabase Pro before public launch (Hobby is non-commercial). |
| Q11 | Resend via SMTP for Supabase Auth mail. Resend HTTP API for the parent-link email. |
| Q12 | No phone on accounts. Scam-report phones stored as HMAC (separate pepper), never displayed. |
| Q13 | Lawyer review before public launch. Class demo uses demo data only. |
| Q14 | ID images at most 7 days (deleted at decision; cron safety net). Rejection metadata 1 year. Audit logs 2 years. Deleted accounts anonymized within 30 days. |
| Q15 | Separate cross-border consent checkbox at signup, logged with version. |
| Q16 | Teen self-declares birthdate. ID-verified parent attests. No teen ID upload. |
| Q17 | One parent may link several teens (max 5). A teen may link 2 parents. |
| Q18 | Teen space behind feature flag `teen_space`, demo only until legal review and staffing. |
| Q19 | Teen DMs yes, between accepted friends only. Parent cannot read. |
| Q20 | 2 moderators plus 1 admin. SLA: verification 48h, teen 12h. Dashboard shows queue age and SLA breaches. |
| Q21 | Reviewer manually checks the birthdate in the register number against the declared birthdate. |
| Q22 | TOTP MFA required for admin and moderator, optional for users. |
| Q23 | Rate limits in Postgres (`rate_limits` + `check_rate_limit`). |
| Q24 | `promote_teens()` by pg_cron daily plus at login. |
| Q25 | A verified person owns at most 3 businesses (DB trigger). |
| Q26 | No payments or escrow. |
| Q27 | Trust score starts at 50, bounded 0-100, formula shown publicly. |
| Q28 | No ads system. |
| Q29 | Outlet applies with registration certificate image (private bucket, deleted at decision). Any verified user can write context notes. |
| Q30 | In-app plus realtime notifications only. |
| Q31 | Mongolian only, i18n-ready. |
| Q32 | `pg_trgm` trigram search. |
| Q33 | Invites optional, tracked as referral sources. |

## 4. Architecture

### 4.1 Stack
Next.js App Router, TypeScript strict, Tailwind, Server Actions, Zod; Supabase (Postgres, Auth email+password, Storage, Realtime, RLS on every table, pg_cron, pg_trgm); Vitest; Playwright; Vercel with Vercel Analytics and Vercel Cron.

### 4.2 Request flow
- Reads (pages): Server Component -> `server/services` -> `server/db`.
- Reads needing client paging (infinite scroll, search, notifications, chat history): component -> hook (`useInfinite...`) -> `lib/api-client` -> `app/api/<resource>/route.ts` -> service -> db.
- Mutations: form component -> Server Action (`server/actions/<resource>.actions.ts`) -> Zod validator -> service -> db. Hooks wrap actions only when client state is needed (optimistic like, pending flag).
- Actions and routes are thin: parse, call one service, return `ok()` or `fail()`. Business logic lives only in services. Only services call `server/db`.
- Realtime: client subscribes (anon key plus user JWT) to `messages` and `notifications` through `lib/realtime` helpers; RLS filters rows.
- Response shape (routes and actions): `{ ok: true, data }` or `{ ok: false, error: { code, message, fields? } }`.
- Error codes: `VALIDATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED` (with `retryAfterSec`), `NOT_VERIFIED`, `AGE_RESTRICTED`, `SUSPENDED`, `MFA_REQUIRED`, `INTERNAL`. `message` is Mongolian (from i18n), never a raw DB error.

### 4.3 Supabase client types

| Client | File | Key | Allowed where |
|---|---|---|---|
| Browser (anon + user JWT) | `src/server/db/browser-client.ts` | anon | Only `lib/realtime` subscriptions and Storage signed-URL display. No table writes from the browser. |
| Request-scoped (cookies, user JWT) | `src/server/db/server-client.ts` | anon + user JWT | Default for every service. RLS applies. |
| Service role | `src/server/db/service-client.ts` | service role | Whitelist only (below). File has `import "server-only"`. |

Service-role whitelist (each use writes an audit row or is a system job):
1. `supabase/seed/*.ts` scripts (admin creation, demo seed and clear).
2. Cron route handlers under `app/api/cron/*` (ID image purge, account anonymization, note clustering).
3. `rate-limit` call for anonymous actors (login, register, waitlist).
4. Admin services: set role, ban/unban, view verification images (signed URL), export user data, outlet approval side effects.
5. Account deletion final step (delete auth user, scrub media).
Lint rule: importing `service-client` outside `src/server/services/admin-*`, `src/server/services/cron-*`, `src/server/services/rate-limit.service.ts`, `supabase/seed` fails CI.

### 4.4 Folder map (from STRUCTURE.md)

Folders follow STRUCTURE.md exactly. Four additions, all justified by the approved approach:
- `src/server/actions/` (B1).
- `src/proxy.ts` (session refresh, ref cookie, admin 8h inactivity, role gate).
- `supabase/` (migrations, seed, config) at repo root.
- `tests/rls/` next to `tests/unit/` and `tests/e2e/`.

| STRUCTURE.md folder | Contents in this project |
|---|---|
| `src/app/` | Route groups: `(public)` landing, `stats`, `scam-check`; `(auth)` `register`, `login`, `forgot-password`, `reset-password`, `verify-email`; `(main)` `feed`, `search`, `u/[handle]`, `b/[id]`, `directory`, `messages`, `notifications`, `market`, `news`, `settings`, `verify`, `invites`; `teen/*`; `admin/*` and `admin/login`; `offline`, `not-found.tsx`, `error.tsx`. Pages compose components only. |
| `src/app/api/<resource>/route.ts` | `feed`, `search`, `notifications`, `messages`, `listings`, `news`, `teen/feed`, `stats`, `growth/visit`, `admin/sources/[id]/qr`, `admin/verification/[id]/images`, `me/export`, `health`, `cron/*`. |
| `src/server/actions/` | `auth.actions.ts`, `profile.actions.ts`, `growth.actions.ts`, `verification.actions.ts`, `posts.actions.ts`, `social.actions.ts`, `messages.actions.ts`, `reports.actions.ts`, `market.actions.ts`, `scam.actions.ts`, `news.actions.ts`, `teen.actions.ts`, `admin.actions.ts`, `invites.actions.ts`. Large ones are split further (`posts-comments.actions.ts`). |
| `src/server/services/` | One file per resource: `auth`, `rate-limit`, `profiles`, `consents`, `growth`, `verification`, `posts`, `comments`, `follows`, `blocks`, `messages`, `notifications`, `reports`, `businesses`, `search`, `listings`, `deals`, `reviews`, `trust`, `scam`, `outlets`, `articles`, `notes`, `teen-*`, `admin-users`, `admin-metrics`, `audit`, `export`, `cron-*`, `invites`. |
| `src/server/db/` | The 3 clients, `queries/<resource>.ts` for query builders, `storage.ts` (upload, signed URL, delete). No HTTP code. |
| `src/server/validators/` | `<resource>.schema.ts` Zod schemas. Every action and route input is parsed here. |
| `src/server/http.ts` | `ok()`, `fail()`, error-code map. Actions reuse these helpers. |
| `src/components/ui/` | Button, Input, PasswordInput, Card, Modal, Skeleton, EmptyState, Toast, StrengthMeter, Badge, Avatar, PullToRefresh. |
| `src/components/layout/` | Header, BottomNav (mobile), Sidebar, Shell, AdminShell, TeenShell, OfflineBanner. |
| `src/components/features/<feature>/` | `auth`, `growth`, `verification`, `profile`, `feed`, `comments`, `dm`, `notifications`, `directory`, `market`, `scam`, `news`, `teen`, `admin`, `invites`. |
| `src/hooks/` | One hook per file, e.g. `useFeed`, `useInfiniteList`, `useMessages`, `useRealtimeNotifications`, `useOnlineStatus`. |
| `src/lib/` | `api-client.ts`, `utils.ts`, `constants.ts`, `age.ts`, `hmac.ts`, `image-compress.ts`, `magic-bytes.ts`, `cursor.ts`, `hashtags.ts`, `bridging.ts`, `trust-explain.ts`, `realtime.ts`, `i18n/mn/<feature>.ts`. Pure, no React (except none). |
| `src/types/` | `api.ts`, `database.types.ts` (generated, excluded from line rule), per-feature types. |
| `src/config/` | `site.ts` (`APP_NAME`, links, limits), `env.ts` (only place reading `process.env`), `flags.ts`. |
| `tests/unit/`, `tests/e2e/`, `tests/rls/` | Mirror `src/`. RLS harness in `tests/rls/`. |
| `docs/claude/` | Workflow docs. `docs/deploy.md` is the one required exception requested by the brief; it lives at `docs/deploy.md` (not inside `docs/claude/`). Flagged OI-6. |
| `supabase/` | `migrations/`, `seed/create-admin.ts`, `seed/demo.ts`, `seed/demo-clear.ts`, `config.toml`. |

100-line rule check: every service, action, validator, component and hook is one concern per file; the plan step must list files with expected sizes.

### 4.5 Environment variables (read only in `src/config/env.ts`, validated by Zod at boot)

| Var | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Supabase clients |
| `SUPABASE_SERVICE_ROLE_KEY` | server | Service client |
| `SITE_URL` | server | Absolute links, QR payload, allowed origin |
| `ID_HMAC_PEPPER` | server | Register-number HMAC |
| `PHONE_HMAC_PEPPER` | server | Scam phone HMAC (different value) |
| `IP_HASH_SALT` | server | Salt for hashing IPs used as rate-limit keys |
| `CRON_SECRET` | server | Bearer token for `/api/cron/*` |
| `RESEND_API_KEY`, `MAIL_FROM` | server | Parent-link email |
| `TEEN_SPACE_ENABLED` | server | Initial value of flag `teen_space` (DB flag wins when present) |
| `TEEN_SIGNUP_CAP` | server | Max currently active teen accounts (default 50, see 6.3) |
| `ID_IMAGE_MAX_AGE_DAYS` | server | Safety-net purge age (default 7) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seed only | First admin, read only by `create-admin.ts` |
| `SUPABASE_DB_URL` | CI/tests | RLS harness connection |

`.env.example` lists all names with empty values. `.env.local` is gitignored.

## 5. Milestones

| M | Scope | Parts |
|---|---|---|
| M0 | Foundation: repo, CI, structure, Supabase local, RLS harness, i18n, UI kit, http helpers, rate limit, flags | - |
| M1 | Auth, growth, verification, admin basics (queue, audit, roles, MFA) | 1, 2, 3, part of 8 |
| M2 | Main network, reports queue, infinite scroll, admin dashboard + user management | 4, 8, part of 10 |
| M3 | Marketplace, trust, scam check | 5 |
| M4 | News, context notes | 7 |
| M5 | Teen space (flagged) | 6 |
| M6 | Invites, hardening, demo seed, docs, remaining metrics | 9, 10 |

Cut line for 2027-02-11: M0-M2 must be complete (parts 1-4 and 8). M3-M5 are beta. M6 hardening items for what ships (rate limits, upload checks, README, deploy doc) are required even if M3-M5 slip.

## 6. Security and privacy requirements

### 6.1 Consent list (logged in `consents` with `kind`, `version`, `granted_at`; no IP stored)
| Kind | When | Content summary (wording TODO, OI-4) |
|---|---|---|
| `terms` | Register | Terms of service |
| `privacy` | Register | Privacy notice: data collected, purposes, retention, rights |
| `cross_border` | Register (separate box) | Names processors and countries: Supabase (Seoul, South Korea), Vercel and Vercel Analytics (global/US), Resend (US). Refusal blocks signup because the service cannot run without them. |
| `id_verification` | Before ID upload | ID front and selfie reviewed by staff, deleted at decision, register number kept only as HMAC |
| `guardian` | Parent accepting a teen | Parent consents on behalf of the teen and attests the teen's birthdate |
| `scam_report` | Submitting a scam report | Evidence and identifiers stored, shown only if upheld, accused may respond |
| `outlet_application` | Outlet apply | Certificate image reviewed and deleted at decision |
| `waitlist` | Waitlist form | Email stored to send launch notice only |
| `data_export` | None | Export needs no consent, only re-authentication |
Consent rows are insert-only. Withdrawing `cross_border` triggers the delete-account flow.

### 6.2 Retention jobs
| Job | Runner | Schedule | Action |
|---|---|---|---|
| `purge_rate_limits` | pg_cron | hourly | delete rows older than 2 days |
| `promote_teens` | pg_cron | daily 00:05 Asia/Ulaanbaatar plus at login | move users who turned 16 |
| `/api/cron/purge-id-images` | Vercel Cron | daily | delete any `id-docs` and `outlet-docs` object older than `ID_IMAGE_MAX_AGE_DAYS`, mark request `expired`, notify user |
| `/api/cron/purge-metadata` | Vercel Cron | daily | delete rejection metadata older than 1 year, audit rows older than 2 years |
| `/api/cron/anonymize-accounts` | Vercel Cron | daily | anonymize accounts whose deletion request is 30 days old (grace allows cancel) |
| `/api/cron/note-clusters` | Vercel Cron | daily | recompute rater clusters |
| `refresh_metrics` | pg_cron | hourly | refresh daily metrics rollup |

### 6.3 Controls
- HMAC-SHA256 with server-only peppers for register numbers and scam phones. Peppers never logged. Rotation is a TODO (OI-7).
- ID images and evidence in private buckets. Reviewers get 5-minute signed URLs. Every issue of a signed URL writes `admin_audit_log` (`action = 'view_id_images'`).
- Roles in `user_roles`, writable only by service role. Never read from JWT user metadata. Role is checked server-side per request.
- Admin session: middleware reads `admin_sessions.last_seen_at`, expires after 8 hours without activity, and requires AAL2 (TOTP) for moderator and admin.
- Logging: a `lib/logger` wrapper strips fields named password, token, email, birthdate, id, image, phone. No request bodies are logged. Test AC-M0-09.
- Uploads: allowed types JPEG, PNG, WebP; max 4 MB (after client compression 1.5 MB); magic-byte check in `lib/magic-bytes.ts`; client re-encodes via canvas to strip EXIF; bucket-level `file_size_limit` and `allowed_mime_types`.
- XSS: React escaping only; no `dangerouslySetInnerHTML`; user text rendered as text; links via an allowlisted linkifier that adds `rel="nofollow noopener noreferrer ugc"`; hashtags rendered as internal links.
- CSRF: Server Actions use Next's origin check with `serverActions.allowedOrigins`. Mutating route handlers (`growth/visit`, cron excluded) verify `Origin` equals `SITE_URL`. Cookies `SameSite=Lax`, `HttpOnly`, `Secure`.
- Headers: CSP (no inline scripts except nonce), `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`.
- Rate limits (C1): login 5 fail/15 min per email-hash and per IP-hash; register 5/hour per IP; waitlist 5/hour per IP; report 10/hour per user; message 30/min per user; post 20/hour per user; comment 60/hour; scam report 5/day; verification submit 5/day; export 3/day; listing create 20/day per user (accepted in M3).
- Enumeration safety: login, forgot-password and register return identical messages whether or not the email exists.
- Account lock after 3 rejected verifications; only an admin can unlock (audit logged).
- No-adult-contact rule enforced in RLS and DB constraints (see data doc), not in services alone.
- Teen signup cap: `TEEN_SIGNUP_CAP` (env) is a launch throttle tied to moderation staffing. It counts currently active teen-space accounts (not deleted, deactivated, banned, promoted or demo; suspended accounts still count), not every teen signup ever; the signup trigger checks it under a lock.
- Demo data: `is_demo = true`, excluded from every metric, stats, invite count and public search unless the viewer is in a demo environment flag. Demo label on every demo item.

## 7. Testing strategy

| Layer | Tool | Scope |
|---|---|---|
| Unit | Vitest (`tests/unit/`) | Zod schemas, `lib/*` pure helpers (age, cursor, hmac, hashtags, bridging, trust-explain, magic-bytes), services with a mocked db layer, error mapping |
| RLS | Vitest + local Supabase (`tests/rls/`, `supabase start`) | Harness creates users per role and space with real JWTs via `supabase.auth.signInWithPassword` on the local stack. Each table has a test file with the matrix: owner, other user, unverified, teen, parent, moderator, admin, anon. Asserts reads return zero rows and writes error. Includes storage policies. |
| E2E | Playwright (`tests/e2e/`) | Key flows: register + confirm (Inbucket mail), login lockout, verification approve and reject, post + comment + like, DM realtime between two browsers, report, teen link and approval, listing + deal + review, scam check, admin queues, 403 for non-admin, offline state |
| Accessibility | `@axe-core/playwright` on main pages | No critical violations |
| CI | GitHub Actions | PR: lint, typecheck, Vitest, `supabase start` + RLS tests, Playwright smoke (`@smoke` tag). Nightly: full Playwright. Migration check: `supabase db reset` must succeed from zero. 100-line checker script fails the build over limit (TS/TSX, excluding `database.types.ts`; SQL checked too). |
| Manual | Checklist in README | Mobile viewport 360 px, screen reader pass on auth pages, Mongolian copy review |

Coverage guidance: services 80% lines; every table has an RLS test file; every AC maps to at least one test id named in the plan.

## 8. Open items and TODOs

| ID | Item | Owner |
|---|---|---|
| OI-1 | Confirm parent minimum age 18 (differs from brief "16+") | Product |
| OI-2 | Legal view on 16-17 users on Main with adults; mitigations in AC-M2-22 | Legal |
| OI-3 | Teen discovery rules (groups and handle code only) | Product, legal |
| OI-4 | Mongolian wording of all consent texts, terms, privacy, scam disclaimer, trust formula text | Legal, team |
| OI-5 | Final app name, trademark check, domain; replace `APP_NAME` | Team |
| OI-6 | Confirm `docs/deploy.md` location outside `docs/claude/` (brief requires it) | Team |
| OI-7 | Pepper rotation plan (HMAC re-keying not possible after images are deleted) | Tech lead |
| OI-8 | Supabase Pro backups and Vercel Pro before launch | Team |
| OI-9 | Grooming escalation procedure (who is called, in 12h SLA) and law-enforcement contact | Ops, legal |
| OI-10 | Context-note thresholds (3 per cluster, 60% helpful) tuned with demo data | Team |
| OI-11 | Mongolian ID card issuance at 16: confirm 16-17 users can actually verify | Product |
| OI-12 | Trust-score weights are first draft | Product |
