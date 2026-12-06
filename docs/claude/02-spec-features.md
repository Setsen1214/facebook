# 02 - Spec (features): milestones, contracts, UI states, acceptance criteria

Part of `02-spec.md`. The STEP 5 reviewer verifies against the AC ids below. Every AC is testable by a Vitest unit, an RLS test, a Playwright flow, or a scripted manual check (marked [manual]).

Global UI rules (apply to every screen, referenced by ACs):
- All copy comes from `src/lib/i18n/mn/<feature>.ts`. No hard-coded Mongolian or English strings in components.
- Mobile first (360 px baseline), touch targets at least 44 px, visible focus, labels bound to inputs, errors announced with `aria-live`, color contrast AA.
- Every list screen has four states: loading (skeleton), empty (message + next action), error (retry), populated. Pages have `loading.tsx`. App has `not-found.tsx`, `error.tsx`, and an offline banner plus `/offline` fallback.
- Every Server Action and route returns `{ ok, data | error }` (see overview 4.2). Forms show field errors from `error.fields`.

Cursor pagination contract (routes in M2+): `GET /api/<resource>?cursor=<opaque>&limit=<10..20, default 15>` returns `{ ok: true, data: { items: [], nextCursor: string | null } }`. Cursor is base64url JSON `(tier?, created_at, id)`, validated by Zod. `limit` outside 10-20 is clamped.

---

## M0 Foundation

Deliverables: repo with STRUCTURE.md folders (via `apply_structure.sh`), Next.js + Tailwind + TS strict, Supabase local (`supabase/config.toml`), CI workflow, 100-line checker (`scripts/check-lines.mjs`), `src/config/{site,env,flags}.ts`, `src/server/http.ts`, three Supabase clients, i18n scaffold, UI kit, `rate_limits`, `feature_flags`, helper SQL functions, RLS harness, `.env.example`, logger.

| AC | Criterion |
|---|---|
| AC-M0-01 | `npm run lint`, `npm run typecheck`, `npm test` all exit 0 on a clean clone after `npm ci`. |
| AC-M0-02 | `scripts/check-lines.mjs` exits non-zero when any `.ts`/`.tsx` file (excluding `src/types/database.types.ts`) or `.sql` migration has 100 or more non-blank lines, and exits 0 on the repo. CI runs it. |
| AC-M0-03 | `supabase db reset` applies all migrations from zero with no error; every `public` table has RLS enabled and forced (a SQL test lists tables without it and expects zero rows). |
| AC-M0-04 | `src/config/site.ts` exports `APP_NAME` (placeholder with a `TODO` comment). A grep test fails if "Facebook" appears in `src/`, `supabase/` or `README.md`, and if the string literal of `APP_NAME` appears outside `site.ts` and `i18n`. |
| AC-M0-05 | `process.env` is read only in `src/config/env.ts` (grep test). Missing required vars make boot fail with a clear message. `.env.example` lists every var of overview 4.5 with no values; `.env.local` is in `.gitignore`. |
| AC-M0-06 | `ok()` and `fail()` unit tests: shapes match the contract, `fail()` never leaks an Error message or stack. |
| AC-M0-07 | `check_rate_limit` allows `max` calls in a window and denies the next with `retry_after_sec > 0`; a new window resets; for `authenticated` callers a forged `subject` is ignored (RLS test). `rate_limits` is not selectable by `authenticated`. |
| AC-M0-08 | RLS harness creates users (`anon`, `user_main`, `user_main_verified`, `teen`, `parent`, `moderator`, `admin`) with real JWTs and exposes `as(user).from(table)`. Harness is documented in `tests/rls/README.md`. |
| AC-M0-09 | Logger unit test: objects containing `password`, `token`, `email`, `birthdate`, `phone`, `image`, `id` fields are redacted. No `console.log` in `src/` (lint rule). |
| AC-M0-10 | Importing `service-client` from a file outside the whitelist in overview 4.3 fails lint. |
| AC-M0-11 | UI kit components render with keyboard focus ring and pass axe in a Playwright smoke page. |
| AC-M0-12 | CI workflow runs lint, typecheck, Vitest, RLS tests, Playwright `@smoke` on PR; and a nightly full Playwright schedule. |
| AC-M0-13 | `feature_flags` readable by authenticated, not writable by any client role (RLS test). `flags.ts` returns the DB value, falling back to env. |

---

## M1 Auth, growth, verification, admin basics (Parts 1, 2, 3, part of 8)

### Routes and pages
| Route | Access | Notes |
|---|---|---|
| `/` | public | Mongolian landing + waitlist form |
| `/stats` | public | live totals |
| `/register`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email` | public | redirect signed-in users by space |
| `/settings` | auth | change password, change email, export, delete account, logout everywhere, MFA setup (optional for users) |
| `/verify` | auth, 16+ Main | consent, upload, status |
| `/admin/login` | public | role check, MFA challenge |
| `/admin` | staff | dashboard shell (full metrics in M2/M6) |
| `/admin/verification`, `/admin/verification/[id]` | staff | queue, side-by-side review |
| `/admin/sources` | admin | create sources, QR download |
| `/admin/audit` | admin | audit log viewer |

### Server Actions (`src/server/actions/`)
| Action | Input (Zod) | Output | Errors |
|---|---|---|---|
| `register` | `{ email, password, confirmPassword, displayName(2-40), birthdate, consents:{terms,privacy,crossBorder}: true }` | `{ next: 'verify-email' }` | VALIDATION (fields), AGE_RESTRICTED (under 13, or 13-15 while flag off), RATE_LIMITED |
| `login` | `{ email, password, remember }` | `{ redirectTo }` (`/teen`, `/feed`, `/admin`) | VALIDATION, RATE_LIMITED, UNAUTHENTICATED (generic), SUSPENDED |
| `logout`, `logoutEverywhere` | none | `{}` | |
| `requestPasswordReset` | `{ email }` | `{}` always | RATE_LIMITED |
| `resetPassword` | `{ password, confirmPassword }` | `{}` | VALIDATION |
| `resendVerification` | `{ email }` | `{}` always | RATE_LIMITED |
| `changePassword` | `{ current, next, confirm }` | `{}` | VALIDATION, UNAUTHENTICATED |
| `changeEmail` | `{ newEmail, password }` | `{ pendingConfirmation: true }` | VALIDATION, CONFLICT-free generic |
| `deleteAccount` | `{ password }` | `{ anonymizeBy: ISO date }` | UNAUTHENTICATED |
| `cancelDeletion` | none | `{}` | NOT_FOUND |
| `adminLogin` | `{ email, password }` | `{ mfa: 'enroll' | 'challenge' | 'done' }` | FORBIDDEN (role), RATE_LIMITED |
| `submitWaitlist` | `{ email, consent: true }` | `{}` | VALIDATION, RATE_LIMITED |
| `createSource` (admin) | `{ slug, label }` | `{ id }` | CONFLICT, VALIDATION |
| `submitVerification` | `{ consent: true, frontPath, selfiePath }` after two upload calls | `{ requestId }` | NOT_VERIFIED-free: CONFLICT (pending exists), FORBIDDEN (locked), RATE_LIMITED |
| `uploadIdImage` | `FormData{ kind:'front'|'selfie', file }` | `{ path }` | VALIDATION (type, size, magic bytes) |
| `decideVerification` (staff) | `{ requestId, decision:'approve'|'reject', reasonCode?, reasonNote?, registerNumber? }` | `{}` | FORBIDDEN, CONFLICT (duplicate HMAC), VALIDATION |
| `unlockVerification` (admin) | `{ userId, reason }` | `{}` | FORBIDDEN |

### Routes (HTTP)
| Route | Method | Request | Response |
|---|---|---|---|
| `/api/stats` | GET | none | `{ ok, data: { users, verified, waitlist, perSource: [{label,count}], updatedAt } }`, cacheable 10 s |
| `/api/growth/visit` | POST | `{ source }` (slug) + cookie | `{ ok }` (increments `source_visits` once per cookie per source per day) |
| `/api/admin/sources/[id]/qr` | GET | admin | `image/png` of `${SITE_URL}/?ref=<slug>`, 512 px |
| `/api/admin/verification/[id]/images` | GET | staff | `{ ok, data: { frontUrl, selfieUrl, expiresInSec: 300 } }`, writes audit |
| `/api/me/export` | GET | auth + re-auth in last 10 min | `application/json` attachment of the user's data |
| `/api/health` | GET | none | `{ ok, data: { status:'up' } }` |
| `/api/cron/purge-id-images` | GET | `Authorization: Bearer CRON_SECRET` | `{ ok, data: { purged } }` |

### UI screens and states
- Landing: hero, value points, waitlist form (email + consent), success, error, rate-limited states. Footer links to terms, privacy, `/stats`, `/scam-check` (once M3 exists).
- Register: email, password with show toggle and strength meter (levels weak/ok/strong by length and character classes), confirm password, display name, birthdate (day/month/year selects), three consent checkboxes (terms, privacy, cross-border) each linking to its text, submit disabled while pending. States: idle, pending, field errors, under-13 message, teen-flag-off message, rate-limited, success redirect to `/verify-email`.
- Login: email, password with toggle, remember me, errors generic, cooldown message with remaining minutes.
- Verify-email: instructions, resend button with cooldown timer, auto-redirect when confirmed.
- Verify page states: not started, consent, uploading (progress), pending review, approved, rejected with reason and resubmit button, locked (contact support).
- Admin verification detail: two images side by side with zoom, declared birthdate, field for the register number, decision form with reason code. States: loading, image expired (reload), already decided.

### Acceptance criteria: Part 1 Auth
| AC | Criterion |
|---|---|
| AC-M1-01 | Register with valid data creates `auth.users`, `profiles` (space by age), `profile_private`, `user_roles(user)` and three `consents` rows with versions; the user must confirm email before the first login succeeds. |
| AC-M1-02 | Register rejects: password shorter than 8, without a letter, or without a number; mismatched confirm; display name outside 2-40; missing any of the three consents. Each returns `VALIDATION` with `fields`. |
| AC-M1-03 | Birthdate under 13 (computed on Asia/Ulaanbaatar date, boundary day tested) is rejected with `AGE_RESTRICTED`; no auth user is created; also rejected if the API is called directly (DB trigger test). |
| AC-M1-04 | Ages 13-15 register as `space='teen'` when flag `teen_space` is on; when off, registration returns `AGE_RESTRICTED` with the coming-soon message and creates nothing (R13). Age 16+ registers as `main`. |
| AC-M1-05 | Strength meter shows weak for `abc12345`-style short/simple, strong for 12+ chars with 3 classes; unit tested. Show-password toggle switches input type and is keyboard operable with an accessible name. |
| AC-M1-06 | Login redirects: teen to `/teen`, 16+ to `/feed`, admin to `/admin`, moderator to `/admin`. Unconfirmed email cannot log in and sees a resend prompt. |
| AC-M1-07 | 5 failed logins within 15 minutes for one email-hash, or from one IP-hash, block further attempts for that key (including with the correct password) with `RATE_LIMITED` and `retryAfterSec`; a success before the fifth failure resets the email counter; counters expire after the window. Messages are identical for unknown and known emails. |
| AC-M1-08 | The browser never calls `signInWithPassword`; a grep test of `src/` finds it only under `src/server/`. |
| AC-M1-09 | "Remember me" unchecked creates a session cookie without `Max-Age`; checked sets a persistent cookie. Cookies are `HttpOnly`, `Secure`, `SameSite=Lax`. |
| AC-M1-10 | `logoutEverywhere` invalidates other sessions (refresh with an older session fails). |
| AC-M1-11 | Forgot-password responds identically for known and unknown emails and is rate limited; the reset link sets a new password that satisfies the password rules; the old password stops working. |
| AC-M1-12 | Change password requires the current password; change email sends confirmation to the new address and the old email remains active until confirmed. |
| AC-M1-13 | A client cannot change role: RLS tests show `user_roles` insert/update/delete denied for `authenticated`; updating `raw_user_meta_data.role` has no effect on authorization (test sets it and still gets 403 on `/admin`). |
| AC-M1-14 | `/admin/login` for a non-staff account returns 403 with no session granted to admin pages; `/admin/*` without a session redirects to `/admin/login`; a signed-in normal user opening `/admin` receives 403. |
| AC-M1-15 | Staff without a TOTP factor are forced to enroll TOTP before any admin page; staff at AAL1 get a challenge; admin pages require AAL2 (E2E with generated TOTP). |
| AC-M1-16 | Admin session expires after 8 hours of inactivity (test with a controllable clock: `last_seen_at` older than 8h forces re-login; activity within 8h refreshes it). |
| AC-M1-17 | `supabase/seed/create-admin.ts` reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from env, creates a confirmed user with role admin, is idempotent, exits non-zero if env is missing, never prints the password, and prints a change-password instruction. |
| AC-M1-18 | Every admin action (role change, ban, unban, source create, verification decision, view of ID images, unlock, flag change) inserts an `admin_audit_log` row with actor, action, target and no PII; `admin_audit_log` cannot be updated or deleted by any role (RLS test). |
| AC-M1-19 | Settings export returns JSON with the user's profile, consents, posts, comments, messages sent, follows, listings and verification status; excludes other users' data and ID images; requires re-authentication; rate limited to 3 per day. |
| AC-M1-20 | Delete account deactivates immediately (cannot log in, content hidden) and shows the anonymization date; user can cancel within 30 days; after the cron on day 30 the profile is a tombstone, PII rows are gone, the auth user is deleted, reviews, scam reports and audit rows remain with no PII. |
| AC-M1-20a | Decision (M1 execution): "cannot log in" in AC-M1-20 means no normal session. Login for a `deactivated` account succeeds with a session the proxy restricts to `/settings/deletion` (anonymization date, cancel, logout only); cancel restores `status=active`. `suspended`/`banned` still get SUSPENDED and no session. |
| AC-M1-21 | Registration and waitlist are rate limited at 5 per hour per IP-hash with `RATE_LIMITED`. |
| AC-M1-22 | The register form's cross-border checkbox is separate, unchecked by default and required; the logged consent has kind, version and timestamp and no IP address column exists. |

### Acceptance criteria: Part 2 Growth
| AC | Criterion |
|---|---|
| AC-M1-23 | The landing page renders in Mongolian with a waitlist form; a valid submission stores one `waitlist_entries` row; a duplicate email returns success without a second row. |
| AC-M1-24 | `?ref=<slug>` with an existing active source sets a 30-day `ref` cookie; an unknown or malformed slug sets no cookie. Waitlist entries and registrations record the cookie's slug in `ref_source`. |
| AC-M1-25 | `/api/growth/visit` increments the source's daily count once per cookie per day (second call same day does not increment). |
| AC-M1-26 | `/stats` shows total users, verified users, waitlist count and per-source counts (sources with fewer than 3 combined entries are grouped as "other"), refreshes every 10 seconds without reload, and excludes `is_demo` rows. `/api/stats` is readable by anon. |
| AC-M1-27 | Admin creates a source (slug unique, pattern `[a-z0-9-]{2,40}`) and downloads a PNG QR (decodes to `${SITE_URL}/?ref=<slug>`; test decodes with a QR library). Non-admin gets 403 on both. |
| AC-M1-28 | Scanning flow E2E: open `/?ref=<slug>`, join waitlist, register; per-source count on `/stats` increments for visit, waitlist and registration. |

### Acceptance criteria: Part 3 Verification
| AC | Criterion |
|---|---|
| AC-M1-29 | An unverified Main user can open Main pages but every create action (post, comment, DM, listing, deal) returns `NOT_VERIFIED`, and RLS rejects the same inserts made directly (RLS tests per table). The UI shows a disabled control with the reason and a link to `/verify`. |
| AC-M1-30 | Starting verification requires the `id_verification` consent; uploading goes to `id-docs` under `<uid>/<request_id>/`; the owner cannot read the objects back (RLS test); another user cannot read or write them. |
| AC-M1-31 | Upload checks: file over 4 MB, a non-image, or a file with a `.jpg` name but non-image magic bytes is rejected with `VALIDATION`; accepted files are JPEG/PNG/WebP. |
| AC-M1-32 | A submitted request creates one pending row; a second submission while pending returns `CONFLICT`. |
| AC-M1-33 | The reviewer sees front and selfie side by side through 5-minute signed URLs; each issuing writes an audit row `view_id_images`; an expired URL returns 403 from storage. |
| AC-M1-34 | Approve with a register number: stores `verified=true`, `verified_at`, `reviewer_id`, `method='manual_id'`, deletes both images from storage, nulls the paths, stores HMAC-SHA256 of the normalized number with `ID_HMAC_PEPPER`, and stores no plain number anywhere (test searches all tables and logs for the plain value). |
| AC-M1-35 | Reject requires `reasonCode` in (`blurry`,`mismatch`,`expired`,`other`) and a note when `other`; images are deleted; `rejection_count` increments; the user sees the reason and can resubmit. |
| AC-M1-36 | Third rejection sets `locked=true`; the user cannot submit again until an admin unlocks with a reason (audited). |
| AC-M1-37 | Approving a request whose HMAC already exists for another user fails with `CONFLICT`, sets `flagged_duplicate`, and the user is not verified. |
| AC-M1-38 | A reviewer deciding their own request is rejected (FORBIDDEN); a non-staff user calling `decideVerification` is rejected. |
| AC-M1-39 | The cron purge deletes `id-docs` objects older than `ID_IMAGE_MAX_AGE_DAYS` and sets request `expired`; it rejects calls without the bearer secret (401). |
| AC-M1-40 | The Verified badge component appears next to the name on profile, post, comment, message header, listing and search result when `verified_public` says so, with the accessible text "Баталгаажсан". |
| AC-M1-41 | The `verifications` table keeps only `verified`, `verified_at`, `reviewer_id`, `method`, `reason` plus counters; no image path remains after a decision (query test). |

### Acceptance criteria: admin basics
| AC | Criterion |
|---|---|
| AC-M1-42 | Moderators see only queue pages; role management and source management are admin-only (403 for moderators on `/admin/sources` write actions). |
| AC-M1-43 | The queue lists pending requests oldest first with age; items older than 48 hours are highlighted. |

---

## M2 Main network, reports, admin dashboard (Parts 4, 8, part of 10)

### Routes and pages
`/feed`, `/search?q=&type=people|posts|businesses`, `/u/[handle]`, `/b/[id]`, `/b/new`, `/directory?category=&city=`, `/messages`, `/messages/[id]`, `/notifications`, `/settings/privacy` (blocked/muted lists), `/admin/reports`, `/admin/users`, `/admin/users/[id]`, `/admin/categories`, `/admin` dashboard.

### Server Actions
| Action | Input | Output | Notes |
|---|---|---|---|
| `updateProfile` | `{ displayName, bio(max 300), city, avatarPath? }` | profile | owner |
| `uploadImage` | `FormData{ kind:'avatar'|'post'|'dm'|'product', file }` | `{ path }` | one image per call |
| `createPost` | `{ body(max 2000), imagePaths[0..4], kind, businessId?, repostOf? }` | post | verified, rate limit 20/h |
| `editPost`, `deletePost` | `{ id, body }`, `{ id }` | post | edit within 15 min |
| `createComment` | `{ postId, parentId?, body(max 1000) }` | comment | 1 reply level |
| `toggleLike` | `{ targetType, targetId }` | `{ liked, count }` | |
| `follow`, `unfollow`, `block`, `unblock`, `mute`, `unmute` | `{ userId }` | `{}` | |
| `createBusiness`, `updateBusiness` | `{ name, categoryId, city, bio, contactKind, contactValue? }` | business | verified, max 3 |
| `upsertProduct`, `deleteProduct` | `{ businessId, name, priceMnt, imagePath?, description }` | product | |
| `openConversation` | `{ userId }` | `{ conversationId }` | AC-M2-22 |
| `sendMessage` | `{ conversationId, body?, imagePath? }` (one required) | message | 30/min |
| `markRead` | `{ conversationId }` | `{ updated }` | |
| `markNotificationsRead` | `{ ids? }` | `{}` | |
| `createReport` | `{ targetType, targetId, reason, note? }` | `{ id }` | 10/h |
| `decideReport` (staff) | `{ id, decision:'uphold'|'dismiss', reason, contentAction?:'hide'|'remove' }` | `{}` | audited |
| `setUserRole` (admin) | `{ userId, role }` | `{}` | cannot change own role |
| `suspendUser`, `banUser`, `unbanUser` (admin) | `{ userId, reason, endsAt? }` | `{}` | audited |
| `upsertCategory` (admin) | `{ kind, slug, nameMn, sort, active }` | category | |

### Routes (HTTP)
| Route | Query | Response items |
|---|---|---|
| `GET /api/feed` | cursor, limit | posts with author, images (urls), counts, `viewerLiked` |
| `GET /api/search` | q (2-80), type, cursor, limit | people, posts or businesses; `#tag` queries match hashtags |
| `GET /api/messages` | conversationId, cursor, limit | messages newest first |
| `GET /api/notifications` | cursor, limit | notifications |
| `GET /api/directory` | category, city, cursor, limit | businesses |
| `GET /api/comments` | postId, cursor, limit | top-level comments with first 3 replies, replies endpoint via `parentId` |

### UI screens and states
- Feed: composer (text, up to 4 images with previews and remove, character counter, disabled with reason if unverified), list with skeletons (3 cards), pull-to-refresh on touch, infinite scroll via IntersectionObserver, "all caught up" message at the end, empty (follow suggestions link), error with retry, offline banner.
- Post card: author with badge, time, body with linkified hashtags, images grid, like, comment, repost, report menu, hide/mute/block menu.
- Profile: avatar, name, bio, city, follow/message buttons, tabs posts/businesses; business profile adds category, products, contact button.
- Messages: conversation list, chat with realtime delivery, image send, "seen" mark, composer, block and report in the header menu; states: empty, loading, sending, failed (retry), blocked (composer disabled with explanation), recipient unverified (cannot start).
- Notifications: list with unread dot, realtime new item, mark all read, empty.
- Admin dashboard: cards for users, verified, sign-ups today and week, per-source table, D1 and D7 return, posts per user per week, open reports; each with a definition tooltip. Queue ages with SLA breach marks.

### Acceptance criteria
| AC | Criterion |
|---|---|
| AC-M2-01 | Profile edit saves display name, bio, city, avatar; other users cannot edit it (RLS). Handle is unique and immutable by the user. |
| AC-M2-02 | A verified user can create a business profile with category, city, contact button; a fourth creation is rejected (DB trigger); an unverified user cannot create one. |
| AC-M2-03 | Products CRUD works for the business owner only; price stored as integer tugrik and displayed with the ₮ sign and thousands separators. |
| AC-M2-04 | Creating a post accepts 0-4 images and text up to 2000 chars; 5 images or 2001 chars is rejected; each image obeys upload rules (4 MB, type, magic bytes). |
| AC-M2-05 | Post kinds `supplier`, `partner`, `employee` render a labeled tag, appear in the feed and are filterable in search. |
| AC-M2-06 | Comments: one reply level; replying to a reply returns `VALIDATION` and the DB trigger rejects it when inserted directly. |
| AC-M2-07 | Likes toggle idempotently; the counter equals row count; double-submit does not create two rows. |
| AC-M2-08 | A repost with a comment creates a post referencing the original; reposting a hidden or removed post is rejected; the original shows "unavailable" if later removed. |
| AC-M2-09 | Hashtags are extracted (unicode letters, digits, underscore, max 30 chars) on create/edit and link to `/search?q=%23tag&type=posts`. Unit tested including Cyrillic. |
| AC-M2-10 | Feed order: all posts from followed accounts (newest first) before others (newest first); no like or comment count affects order (test with a viral non-followed post). Own posts are included. |
| AC-M2-11 | Feed pagination: 15 items per page by default, `limit` clamped to 10-20, `nextCursor` null on the last page, no duplicates or gaps across pages with stable data (test with 50 posts). |
| AC-M2-12 | Infinite scroll loads the next page when the sentinel is visible, shows a skeleton while loading, shows "all caught up" when `nextCursor` is null, and pull-to-refresh reloads page 1 (Playwright with touch emulation). |
| AC-M2-13 | Search for people, posts and businesses uses trigram matching (typo of one letter still finds a name), is cursor paginated, excludes blocked, banned and removed items, and requires at least 2 characters. |
| AC-M2-14 | Follow/unfollow works; self-follow is rejected; follows to a teen-space user are rejected. |
| AC-M2-15 | Block: after A blocks B, neither sees the other's posts, comments, profile in search, nor can message or follow; existing follows are removed. Verified by RLS tests in both directions. |
| AC-M2-16 | Mute hides the user's posts from the muter's feed and notifications without notifying the muted user; the muted user can still see the muter. |
| AC-M2-17 | Notifications are created for follow, like, comment, reply, repost, mention, message and moderation outcome; shown in realtime in a second browser within 3 seconds; unread count updates; a user cannot read another user's notifications (RLS). |
| AC-M2-18 | Business directory filters by category and city, combine with AND, paginates, shows only visible businesses. |
| AC-M2-19 | A report can be created for post, comment, profile, business and message; it requires a reason; it appears in `/admin/reports` oldest first with priority; the reporter sees only its own report status. |
| AC-M2-20 | Reports on teen-space targets or `minor_safety` have priority `urgent` and sort first; the queue shows age and 12-hour SLA breach for urgent items. |
| AC-M2-21 | A staff decision requires a reason; hide or remove sets the post status, the author sees the reason on the item and in a notification, and an audit row and a `moderation_actions` row exist. |
| AC-M2-22 | DMs: both users must be verified, 16+, `main`, not blocked. If either user is under 18 (from birthdate), the DM can be opened only when a follow exists in either direction. Direct insert into `messages` outside these rules fails (RLS). |
| AC-M2-23 | Messages arrive in realtime in the other browser within 3 seconds; image messages work with the same upload rules; `read_at` is set when the recipient opens the chat and the sender sees a "seen" mark. |
| AC-M2-24 | A non-participant (including staff and the sender's parent) cannot select messages (RLS test across all roles). |
| AC-M2-25 | Block and report are available from the chat menu; reporting attaches a snapshot of the last 20 messages for staff; blocking disables the composer immediately. |
| AC-M2-25a | While a block exists (either direction) the messages are hidden from both sides; the conversation row stays listed and shows the blocked state with the composer disabled; unblocking shows the messages again (orchestrator decision, accepted). |
| AC-M2-26 | An unverified user and a teen cannot open or send DMs (RLS and action test). |
| AC-M2-27 | Rate limits return `RATE_LIMITED` after: 20 posts/hour, 60 comments/hour, 30 messages/minute, 10 reports/hour (parameterized test). |
| AC-M2-28 | User content is rendered as text: a post containing `<script>` and `<img onerror>` shows literally and executes nothing (Playwright). Links get `rel="nofollow noopener noreferrer ugc"`. |
| AC-M2-29 | Admin user management: search by handle/name/email, view a user's status and verification state (no birthdate beyond age), change role (admin only, not self), suspend/ban with reason and optional end, unban; each action writes an audit row; a banned user cannot log in and their content is hidden; the user sees the reason. |
| AC-M2-30 | Admin category management creates, renames, reorders and deactivates categories; deactivated categories stay on existing items but cannot be chosen for new ones. |
| AC-M2-31 | Dashboard metrics match fixtures: total users, verified, sign-ups today and in 7 days, per source, D1 return (share of users whose signup day+1 appears in `user_activity_days`), D7 return (day+7), posts per active user per week, open reports; `is_demo` excluded. |
| AC-M2-32 | All cursor lists in M2 (feed, search, messages, notifications, directory, comments, admin queues) share one `useInfiniteList` hook and one cursor helper (grep test) and pass AC-M2-11. |

---

## M3 Marketplace, trust, scam check (Part 5)

### Routes and pages
`/market`, `/market/new`, `/market/[id]`, `/market/mine`, `/deals/[id]`, `/u/[handle]` (trust panel), `/scam-check` (public), `/scam-report/new`, `/scam-check/[reportId]/respond`, `/admin/scam`, `/admin/categories` (listing kind).

### Server Actions and routes
| Action | Input | Output |
|---|---|---|
| `createListing` / `updateListing` / `markSold` | `{ title(3-80), priceMnt(0..10^10), categoryId, city, condition, description(max 2000), imagePaths[0..6] }` | listing |
| `startDeal` | `{ listingId }` | `{ dealId, conversationId }` |
| `confirmDeal` | `{ dealId }` | deal |
| `submitReview` | `{ dealId, stars 1-5, body(max 1000) }` | review |
| `submitScamReport` | `{ subjectKind, subject, scamType, description(20-2000), evidencePaths[1..5], consent: true }` | `{ id }` |
| `decideScamReport` (staff) | `{ id, decision:'uphold'|'dismiss', reason }` | `{}` |
| `respondToScamReport` | `{ reportId, kind:'response'|'appeal', body }` | `{}` |
| `decideScamResponse` (staff) | `{ id, decision, reason }` | `{}` |
| `GET /api/listings` | q, category, city, minPrice, maxPrice, condition, sort(newest|price_asc|price_desc), cursor, limit | listing cards |
| `GET /api/scam-check` (public) | `q` (username, phone, or profile URL), rate limited 30/min per IP-hash | `{ matches: [{ username, type, date, decisionSummary, response? }], disclaimer }` |

### UI states
Listing form with photo picker (max 6, reorder), price input with ₮ formatting, previews, errors. Listing page with seller trust score and explanation drawer, "Contact seller" (opens DM; disabled with reason for unverified or self). Deal page: both confirmation buttons with status, then review form. Scam check: search box, results (upheld only), "no confirmed reports found" neutral message with disclaimer, response/appeal text. Report form: type, description, evidence upload, consent. Empty, loading, error for all lists.

### Acceptance criteria
| AC | Criterion |
|---|---|
| AC-M3-01 | Only verified users can create listings (action and RLS); an unverified user sees the locked state with link to `/verify`. |
| AC-M3-02 | Listing validation: up to 6 photos, title 3-80, integer price at least 0 displayed in ₮, category from active categories, city, condition enum, description max 2000; the 7th photo is rejected (trigger). |
| AC-M3-03 | Listing search and filters (text, category, city, price range, condition, sort) combine with AND; cursor paginated; sold, hidden and removed listings are excluded from results. |
| AC-M3-04 | "Contact seller" opens a DM only if the buyer is verified; self-contact is rejected. |
| AC-M3-05 | A deal completes only when both parties have confirmed; one party confirming twice does nothing; a third user cannot confirm (RLS). |
| AC-M3-06 | Each party can submit exactly one review per completed deal; stars outside 1-5 rejected; a review before completion or for a non-counterparty is rejected; reviews cannot be edited. |
| AC-M3-07 | Trust score matches `compute_trust_score` fixtures (base 50; each part within caps; clamped 0-100); the profile shows the score and a Mongolian explanation list generated from the breakdown; unit tests prove the TS explanation and SQL agree. |
| AC-M3-08 | Trust score recomputes after a completed deal, a review, an upheld scam report, and verification, within the same transaction. |
| AC-M3-09 | A scam report requires verified reporter, consent, type, description 20-2000 chars and 1-5 evidence images; it lands in `/admin/scam`; the reporter cannot read other reports; limit 5 per day. |
| AC-M3-10 | Scam subject by phone is normalized (strip spaces, `+976`, dashes), HMAC-SHA256 with `PHONE_HMAC_PEPPER`, stored as bytea; the plain phone is never stored, logged, returned or rendered (search of tables, logs and API responses in tests). |
| AC-M3-11 | Public Scam check returns only `upheld` reports; open and dismissed reports are never returned; it never returns reporter identity, evidence, descriptions' reporter details or phone data; a phone query matches via HMAC. |
| AC-M3-12 | Scam check searches by username, by phone and by profile link (`/u/<handle>` URL parsed to handle); an unmatched query shows a neutral message, not "safe". The disclaimer text is always visible. |
| AC-M3-13 | The accused can submit a response or appeal on an upheld report; staff can accept (report becomes `dismissed` and disappears from public check) or reject; a pending response is shown next to the entry. |
| AC-M3-14 | Staff decisions on scam reports require a reason and write audit rows; upholding notifies the accused. |
| AC-M3-15 | Admin manages listing categories (same rules as AC-M2-30). |
| AC-M3-16 | Evidence objects are in `scam-evidence`; only the reporter and staff can read them (storage RLS tests). |
| AC-M3-17 | Public scam-check endpoint is rate limited and reachable by anon; other scam tables are not (RLS tests with anon). |

---

## M4 News and context notes (Part 7)

### Routes and pages
`/news` (followed outlets, chronological), `/news/outlets`, `/news/o/[slug]`, `/news/a/[id]`, `/news/apply`, `/news/write`, `/news/a/[id]/edit`, `/admin/outlets`.

### Actions and routes
| Action | Input | Output |
|---|---|---|
| `applyOutlet` | `{ name, description, certPath, consent: true }` | `{ id }` |
| `decideOutlet` (staff) | `{ id, decision, reason }` | `{}` |
| `publishArticle` | `{ outletId, title, body, authorName, sources:[{label,url}] (1..10) }` | article |
| `editArticle` | `{ id, title?, body?, correctionSummary(10-500) }` | article + correction |
| `followOutlet`, `unfollowOutlet` | `{ outletId }` | `{}` |
| `addContextNote` | `{ articleId, body(20-800) }` | note |
| `rateNote` | `{ noteId, helpful }` | `{}` |
| `GET /api/news` | scope(followed|all), cursor, limit | articles chronological |

### UI states
Article page: outlet name with badge, author, publish date, body, sources list, corrections history (collapsible, each entry date and summary, visible without login-gating beyond app login), context notes section (only shown notes; "No note yet"), "Add note" and rating buttons for verified users. Feed of followed outlets; empty state suggests outlets.

### Acceptance criteria
| AC | Criterion |
|---|---|
| AC-M4-01 | Only a verified user can apply; the certificate image is stored in `outlet-docs`, and deleted on decision; non-staff cannot read it. |
| AC-M4-02 | Only `approved` outlet members can publish; a pending, rejected or suspended outlet cannot (RLS and action tests); approval requires a reason on reject. |
| AC-M4-03 | An article requires title, body, author name and 1-10 sources with http/https URLs (javascript: and data: URLs rejected); it shows outlet, author, date and sources. |
| AC-M4-04 | Editing a published article requires a correction summary; the edit creates an `article_corrections` row and the corrections history shows date and summary newest first; the original publish date is unchanged; corrections cannot be deleted or edited (RLS). |
| AC-M4-05 | `/news` default scope is outlets the user follows, ordered by `published_at` descending only; a non-followed outlet's article does not appear; no engagement or "boost" field exists in the query (code review item and test with varying note counts). |
| AC-M4-06 | Any verified user can add one context note per article; unverified users cannot; note authors cannot rate their own note. |
| AC-M4-07 | A note is shown only when `note_bridge_status = 'shown'`: at least 3 helpful ratings from each cluster and at least 60% helpful in each (fixtures: one-sided helpful ratings do not show it; both-cluster ratings do). |
| AC-M4-08 | `lib/bridging.ts` clustering is deterministic: the same ratings produce the same clusters; raters with fewer than 5 ratings are unclustered; unit tested with a two-camp fixture. |
| AC-M4-09 | The note cron `/api/cron/note-clusters` rejects missing bearer secret and updates `note_rater_clusters`. |
| AC-M4-10 | Reports can be filed against articles and notes and reach the report queue. |
| AC-M4-11 | Admin outlet queue shows applications oldest first with age; decisions are audited. |

---

## M5 Teen space (Part 6, behind flag `teen_space`)

### Routes and pages
`/teen` (pending approval, feed), `/teen/link-parent`, `/teen/friends`, `/teen/groups`, `/teen/groups/[id]`, `/teen/groups/new`, `/teen/profile`, `/teen/messages`, `/parent` (dashboard), `/parent/accept?token=`, `/admin/teen` (moderation queue).

### Actions and routes
| Action | Input | Output |
|---|---|---|
| `inviteParent` | `{ parentEmail }` | `{}` (email sent by Resend; email not stored) |
| `respondParentLink` (parent) | `{ token, accept, attestBirthdate: true, consent: true }` | `{}` |
| `revokeParentLink` | `{ linkId }` | `{}` |
| `updateTeenProfile` | `{ displayName, avatarPath?, hobbies[0..10] }` | profile |
| `requestFriend`, `respondFriend`, `removeFriend` | `{ handleCode }`, `{ id, accept }`, `{ userId }` | `{}` |
| `createTeenGroup`, `joinTeenGroup`, `leaveTeenGroup` | `{ name, kind, description }`, `{ groupId }` | group |
| `createTeenPost` | `{ body, kind, groupId?, imagePaths[0..4] }` | post (status by rule) |
| `createTeenComment` | `{ postId, body }` | comment |
| `sendTeenMessage` | `{ conversationId, body?, imagePath? }` | message |
| `updateTeenSettings` (parent/teen) | settings | settings |
| `decideTeenContent` (staff) | `{ type: 'post'|'group', id, decision, reason }` | `{}` |
| `GET /api/teen/feed` | cursor, limit | teen posts visible to the viewer |

### UI states
TeenShell visually distinct from Main. Pending approval screen (explains waiting, link parent, resend). After approval: feed, composer (images show "pending review" status), groups, friends, messages, profile edit with hobbies. Parent dashboard: linked teens, per teen: friends list with remove, groups list, privacy toggles; no message access; clear text "Messages are private". Moderation queue sorted by priority then age with 12h SLA marking.

### Acceptance criteria
| AC | Criterion |
|---|---|
| AC-M5-01 | With flag `teen_space` off, `/teen` and `/parent` show the coming-soon page, teen registration is rejected (AC-M1-04), and teen tables reject all writes (RLS depends on the flag function). |
| AC-M5-02 | Teen registration fixes `space='teen'`; the teen sees only teen routes; opening `/feed` or `/market` redirects to `/teen` (middleware) and teen JWT queries on main tables (posts, listings, businesses, articles, profiles of others) return zero rows (RLS). |
| AC-M5-03 | Main users (any age, any role except staff) cannot select any teen table row, teen storage object, or teen profile (RLS across all teen tables, parameterized). |
| AC-M5-04 | A teen cannot post, comment, create a group or send friend requests before a parent link is `approved` (RLS and action). |
| AC-M5-05 | Teen enters a parent email: an email is sent with a one-time 7-day token; token is stored hashed; the email is not stored; the link works once; expired or reused tokens return an error. |
| AC-M5-06 | The parent must be logged in as an ID-verified user, 18 or older by declared birthdate, with the account email equal to the invited email; an unverified, under-18 or different-email account cannot accept. A parent can be linked to at most 5 teens; a teen to at most 2 parents. |
| AC-M5-07 | Parent acceptance requires the `guardian` consent and an attestation of the teen's birthdate (stored as `birthdate_attested=true`); the moderation dashboard lists 10% (min 1 per day) of new links for staff spot-check [manual review step documented]. |
| AC-M5-08 | Teen profile exposes only display name, avatar and hobbies; no bio, city, birthdate or real email is selectable by other teens (column test). |
| AC-M5-09 | Friends only: a teen can find another teen only by exact handle code or inside a shared active group; messages, profile and posts are visible only to accepted friends or group members as specified; a main user with the handle code cannot send a request (RLS). |
| AC-M5-10 | No adult can contact a teen: inserts by any non-teen into `conversations`, `messages`, `teen_friendships`, `teen_comments`, `parent_links` as sender fail, except a linked, approved, verified parent which is allowed only to view teen profile, friends, groups, settings and teen posts, not to message through the app's DM table. (RLS test matrix with adult user, unverified adult, verified unlinked adult, linked parent.) |
| AC-M5-11 | Teen DMs work between accepted friends, with realtime, and are blocked when `dm_allowed=false`. Parent select on teen `messages` returns zero rows (RLS test). |
| AC-M5-12 | Teen image posts and new groups start `pending` and are not visible to others until staff approve; text-only lifestyle, hobby and homework posts in active groups are visible immediately; staff decisions require a reason and are audited. |
| AC-M5-13 | Reports from teens are `urgent`, appear first in the queue, and the queue shows 12h SLA breach; a `minor_safety` report on any target is also `urgent`. |
| AC-M5-14 | Parent dashboard shows each linked teen's friends and groups and lets the parent remove friends and change privacy settings (`teen_settings`); the teen can tighten settings but not loosen those set by the parent. |
| AC-M5-15 | The dashboard offers no route or API to read a teen's DMs; `GET /api/messages` for a teen conversation as parent returns `FORBIDDEN`. |
| AC-M5-16 | `TEEN_SIGNUP_CAP` is enforced atomically: the account past the cap gets a waiting message and nothing is created. |
| AC-M5-17 | `promote_teens()` moves a user whose 16th birthday is today (boundary test: day before no, day of yes), is idempotent, and runs at login for that user. |
| AC-M5-18 | After promotion: `space='main'`, profile uses the teen's display name and avatar, hobbies and groups are dropped, parent link is `revoked(promoted)`, the user is unverified with a banner to verify, and each accepted friendship becomes a mutual follow when both friends are `main` (the later promotion completes it). |
| AC-M5-19 | A promoted user cannot see teen content afterwards; an adult cannot contact a still-teen user through any path (regression run of AC-M5-10 after promotion of others). |
| AC-M5-19a | While two friends are in different spaces (one promoted, one still a teen) their friendship is `dormant`: neither sees the other's profile or content, messages or friends the other (enforced in RLS and SQL helpers), and it appears in neither friends list nor the parent dashboard; the younger user's promotion turns it into mutual follows (RLS test `teen-dormant-friendship`). |
| AC-M5-20 | Teen storage bucket `teen-media` is private; signed URLs expire in 10 minutes; main users and anon cannot read (storage RLS test). |
| AC-M5-21 | Teen content is excluded from Main search, directory, feed, news, stats and scam-check (query tests). |
| AC-M5-22 | A teen's own deletion or the parent's request to delete follows the account deletion flow; teen DMs content is tombstoned. |
| AC-M5-22a | Teen conversations are readable only while both participants are in the teen space; once either leaves (promotion), the archive is hidden from both and purged 30 days later. Deleted teen DM bodies are kept 30 days for staff at aal2 only (evidence), then purged; this includes account deletion. Exception: a user's own data export (PDPL access right) includes their own sent teen messages. |

---

## M6 Invites, hardening, demo seed, docs (Parts 9 and 10)

### Routes and actions
`/invites`, `create_invite` action, `/offline`, `not-found.tsx`, `error.tsx`, `docs/deploy.md`, `README.md`, `supabase/seed/demo.ts`, `demo-clear.ts`. Scripts: `npm run seed:demo`, `npm run seed:demo:clear`.

### Acceptance criteria: invites and hardening
| AC | Criterion |
|---|---|
| AC-M6-01 | A verified user can create up to 5 invite links `?ref=invite-<id>`; the sixth is rejected; unverified users cannot create any. |
| AC-M6-02 | `/invites` shows each link with copy button and joined count equal to registrations with that `ref_source`, excluding demo accounts. |
| AC-M6-03 | Invite sources appear in `/stats` per-source and dashboard per-source counts under a grouped "invites" label (not per user, to avoid exposing individuals). |
| AC-M6-04 | Empty, loading, 404, 500 and offline states exist for every list screen and globally: unknown route shows the Mongolian 404 with link home; a thrown server error shows the Mongolian 500 without stack; going offline shows the banner and `/offline` for navigations (Playwright `context.setOffline`). |
| AC-M6-05 | Rate limits exist and are tested for registration, login, reports, messages, posts, comments, scam reports, verification submissions, exports and public scam-check (parameterized test table matching overview 6.3). |
| AC-M6-06 | Security review checklist doc `docs/security-review.md` is completed with test links; every table appears in an RLS coverage report generated by a script that fails when a table has no test file. |
| AC-M6-07 | Upload checks apply to every upload path (avatar, post, DM, product, listing, evidence, ID, teen, certificate): size, mime, magic bytes, one test per path. |
| AC-M6-08 | XSS: stored payload tests across post, comment, bio, display name, listing, article, note, message, group name render inert (Playwright). |
| AC-M6-09 | CSRF: a cross-origin POST to a Server Action endpoint and to mutating routes is rejected; `Origin` check test. |
| AC-M6-10 | Security headers present on HTML responses (CSP, nosniff, referrer policy, frame-ancestors). |
| AC-M6-11 | `README.md` covers setup, env, local Supabase, scripts, tests, folder map, team roles; `docs/deploy.md` covers Vercel, Supabase (region, extensions, cron, SMTP, storage buckets, flags), env vars, post-deploy checks, Pro upgrade note. A fresh teammate can run the app locally by following the README only [manual]. |
| AC-M6-12 | Vercel Analytics is mounted, and listed in the cross-border consent text; no analytics code loads on `/admin`. |

### Acceptance criteria: Part 10 infinite scroll
| AC | Criterion |
|---|---|
| AC-M6-13 | Every feed and search (main feed, search tabs, directory, market, news, teen feed, notifications, messages, admin queues) uses cursor pagination with 10-20 items per page and the shared hook; verified by one parameterized test over all list endpoints. |
| AC-M6-14 | Every infinite list has a skeleton, pull-to-refresh on touch and "all caught up" at the end (Playwright over each list screen). |

### Acceptance criteria: demo seed
| AC | Criterion |
|---|---|
| AC-M6-15 | `npm run seed:demo` against local Supabase creates: 30 users, 10 businesses, 8 teens plus a linked parent, 150 Mongolian posts with comments and likes, 40 listings with reviews, 5 invented outlets, 30 articles, one article with a correction history, context notes (with raters in both clusters so at least one note is shown), 40 teen posts, and a few scam reports (including upheld). Counts asserted by script output and a SQL check. |
| AC-M6-16 | All seeded rows have `is_demo=true` and the UI shows a "Demo" label on demo users, posts, listings, outlets, articles, teen content and scam entries. |
| AC-M6-17 | Demo rows are excluded from `/stats`, dashboard metrics, `metrics_daily`, invite counts and the waitlist counts (tests insert demo and real rows and compare). |
| AC-M6-18 | Demo accounts use `@demo.invalid` emails, random unusable passwords, and cannot log in. Seed refuses to run when `NODE_ENV=production` unless `--force` and an env confirmation var are given. |
| AC-M6-19 | Seed content is Mongolian Cyrillic, uses only generated placeholder images (solid or pattern, no photographs of people) and invented names, outlets and numbers. |
| AC-M6-20 | `npm run seed:demo:clear` deletes every `is_demo=true` row and storage objects the seed created, leaves non-demo rows untouched, and is idempotent (second run reports 0). |
| AC-M6-21 | Seed is idempotent or refuses to double-seed (running twice does not exceed the counts). |
| AC-M6-22 | Metrics: posts per user per week, D1 and D7 return fixtures pass with seeded activity days excluded from real calculations (AC-M2-31 regression). |

---

## Cross-cutting acceptance criteria

| AC | Criterion |
|---|---|
| AC-X-01 | Every table has an RLS test file covering owner, other user, anon and (where relevant) unverified, teen, parent, staff; the suite proves a user cannot read or write another user's private data (profile_private, verifications, consents, messages, notifications, blocks, mutes, id-docs, scam evidence, teen rows). |
| AC-X-02 | No file in `src/` (TS/TSX) has 100 or more non-blank lines (checker). |
| AC-X-03 | No secret value is committed: a scan for service role key, peppers and `ADMIN_PASSWORD` patterns in git history of the working tree finds none; `.env.example` has no values. |
| AC-X-04 | No password, ID image, register number, phone or email appears in server logs during the E2E suite (log capture assertion). |
| AC-X-05 | All screens pass axe with no critical or serious violation at 360 px and 1280 px widths, and are fully keyboard operable [E2E + manual]. |
| AC-X-06 | No ads, political boost or engagement ranking exists: no table, route or query ordered by like/comment counts for feeds (code search test). |
| AC-X-07 | One-person-one-account is enforced by `id_hashes` uniqueness (AC-M1-37) and pseudonym display names are allowed (a pseudonym passes validation). |
