# 05 — Review (STEP 5), round 1

Reviewer: `reviewer` agent (Opus), working independently. HEAD 95edbaf. The review covers local scope only. Cloud tasks T-M2-C1..C4 and T-M6-31/32 are **PENDING (cloud)**.

## Verdict: **FIX FIRST**

## Commands run

| Command | Result |
|---|---|
| lint, typecheck | exit 0 |
| `npm test` | 132 files, 726 passed |
| RLS (seed-clear excluded so the user's demo data stays intact) | 98 files, 578 passed |
| check:lines | 1081 files OK |
| scan-secrets | clean |
| rls-coverage | 64 tables / 98 test files |
| build | exit 0 |
| E2E, selected: headers, csrf, admin-access, system-states, admin-categories, ui-kit, posts, dm, analytics | 68 passed |

Catalog checks:
- RLS is enabled and forced on every public table.
- All ~150 SECURITY DEFINER functions set `search_path=""`.
- Staff access requires aal2.
- Anon can use only `scam_public`, `sources_public`, `stats_public`, `is_feature_on`, `is_active_source` and `scam_check`.

## AC summary

- Most ACs PASS. Cloud ACs are PENDING.
- **PARTIAL** ACs:
  - AC-M1-07 (H2)
  - AC-M1-19 (M4)
  - AC-M1-22 (H1)
  - AC-M2-32, AC-M6-13, AC-M6-14 (M7)
  - AC-M5-19a (M1)
- AC-M2-27 passes at the service layer only (M3).
- AC-M1-39 passes for id-docs only (M6).

## Findings

### Critical
None. No adult other than a linked, verified 18+ parent or staff at aal2 can read, friend or message a teen.

### High
- **H1.** The signup trigger does not require consents, and GoTrue allows 6-character passwords with no rules (`config.jsonc:212,218,221`).
  - A direct `/auth/v1/signup` creates an account with no PDPL consent rows.
  - It also skips the register rate limit and the password rule.
- **H2.** The login lockout can be bypassed through GoTrue's `/auth/v1/token`. Failures are counted only on the Server Action path. This blocks launch.

### Medium
- **M1.** The teen DM archive stays readable across spaces indefinitely. `messages_select_participant` has no space check, and `purge_teen_archives` runs only once both users are in main. The dormant test never sends a pre-promotion message.
- **M2.** The teen moderation queue applies `limit(100)` with no `order` (`admin-teen.service.ts:39-40`). The oldest and urgent items can be dropped.
- **M3.** Rate limits exist only in services. Direct PostgREST inserts on posts, comments, messages, reports and listings bypass them.
- **M4.** The export is incomplete. Sent messages are hidden under a block. Teen sections come back empty when the flag is off.
- **M5.** The seed guard relies only on `NODE_ENV`. The seed flips the global teen flag, and there is no demo-visibility flag (spec 6.3).
- **M6.** The purge cron skips `outlet-docs` and sends no expiry notification (`cron-purge-id-images.service.ts:14`).
- **M7.** Admin queues (verification, scam, outlets, teen) use fixed limits instead of cursor lists.

### Low
- **L1.** Teen helper functions (`teen_can_see`, `is_parent_of`, …) accept arbitrary uuids from any authenticated user, so anyone can probe the graph.
- **L2.** DM signed URLs last 3600 s. The spec says 10 min.
- **L3.** The parent email hash is unsalted SHA-256. It should be an HMAC with a pepper.
- **L4.** Tests that read only the first 1000 auth users or profiles can pass without checking anything. Affected: `signup-triggers`, `teen-signup-cap`, `teen-flag-off`, e2e `helpers/users.ts`, `profiles.rls`.
- **L5.** The env-to-DB teen cap is overwritten on every signup. The `cron-` naming is used to get past the lint whitelist.
- **L6.** `stats_public.users` includes teens.
- **L7.** `teen_media_insert_own` does not require an approved teen.
- **L8.** `allowedOrigins` is hard-coded to localhost:3000 in every environment.
- **L9.** There is no way to withdraw cross-border consent.
- **L10.** Nothing checks that `ID_HMAC_PEPPER` and `PHONE_HMAC_PEPPER` differ.
- **L11.** Minor layering slips: `auth/callback`, and types imported from `server/db/queries`.
- **L12.** A promoted user's old comments stay visible in the teen space.
- **L13.** The rls-coverage heuristic is weak.
- **L14.** `clientIp` trusts XFF (fine on Vercel only). This should be documented.
- **L15.** A sender can tombstone a teen DM before it is reported, which can destroy grooming evidence.

## Must fix before SHIP (local)
1. H1
2. M1
3. M2
4. M4
5. M5 (the guard part)

## Required before public launch
- H2, M3, M6, M7
- the M5 demo-visibility flag
- the cloud tasks

## Accepted deviations (stricter than the spec)
- Parents get no access to teen posts or profiles.
- Teen DMs are text-only.
- Deactivated users can log in only to reach the deletion page.

---

# Round 2 (HEAD 0432674)

**Verdict: FIX FIRST** (one regression).

## Commands
- `npm test`: 730 passed
- RLS: 603 passed (seed-clear excluded)
- Lines: 1097 files OK
- rls-coverage: 66 tables / 103 files
- Lint, typecheck, build, secret scan: all clean
- Targeted E2E: 62 passed (auth-register, teen-onboarding, teen-parent, teen-promotion, teen-social, dm, settings, admin-access)

## Round-1 items
H1, M1, M2, M4, M5, L1, L2, L4, L6, L7, L12 and L15 are all **RESOLVED**.

## Child safety
No critical child-safety path. Teen DMs are now closed across spaces. Retained message bodies are visible only to staff at aal2.

## New findings
- **N1 (Medium, must fix): Cyrillic-only passwords.** GoTrue's `letters_digits` rule requires an ASCII letter. The app rule accepts Cyrillic letters. So a password like `нууцүгээ123` passes the form, then fails at GoTrue with a generic or wrong error.
- **N2 (Low, spec):** `export_my_rows` returns a promoted user's own teen DM bodies. AC-M5-22a says the archive is "hidden from both".
- **N3 (Low, launch):** consent versions are not validated in the trigger.
- **N4 (Low):** the teen queue reports query is unordered and capped at 1000. A large `.in()` list can overflow the request URL.
- **N5 (Low):** `teen_blocked_between` and `is_teen_group_member` are still callable with any uuids.
- **N6 (Low, tests):** RLS runs leave `teen_dm_retained` rows behind.

Side effect: E2E left `teen_space` on. The orchestrator reset it to off.

## Orchestrator decisions for the fix
- **N1:** keep GoTrue at `minimum_password_length` 8 with `password_requirements: ""`. The app rule (a letter, Cyrillic or Latin, plus a digit) stays the policy. A direct-API signup can still skip the letter and digit rule, but that weakens only the caller's own account. Map `weak_password` to correct field errors.
- **N2:** an exception for the user's own data export (PDPL access right). Record it in AC-M5-22a.
- **N4, N5, N6:** fix now.
- **N3:** before launch.

---

# Round 3 (HEAD 3636076)

**Verdict: SHIP** (local scope)

## Commands
| Check | Result |
|---|---|
| Lint, typecheck, build | clean |
| check:lines | 1101 files OK |
| Secret scan | clean |
| rls-coverage | 66 tables / 103 files |
| `npm test` | 739 passed |
| RLS (seed-clear excluded) | 607 passed |
| Targeted E2E | 56 passed |
| teen-flag-off E2E | 2 passed |
| Reviewer's own end-to-end check of Cyrillic passwords (register, confirm, log in, change password) | passed |

## Status
- **N1:** RESOLVED. The running stack has min length 8 and no character requirement. Weak-password errors are mapped to the right field and message in register, change and reset.
- **N2:** RESOLVED. The export exception is recorded in AC-M5-22a.
- **N4:** RESOLVED.
- **N5:** RESOLVED. Every caller passes `auth.uid()`. Foreign uuids are refused.
- **N6:** RESOLVED.
- **Child safety:** no critical path.

## New Low findings
- **N7:** The form caps passwords at 72 characters, but GoTrue/bcrypt caps at 72 **bytes**. A Cyrillic password of about 37–72 characters passes the form, then fails with a generic error. Fix: check the byte length, or map `validation_failed` to `passwordLong`. Also, the `pwned` reason maps to the "too short" message. This matters only if leaked-password protection is turned on.
- **N8:** `parent-link-fns.rls.test.ts` leaves 5 orphan profiles per run, because it uses raw `deleteUser` instead of `dropUser`.

## Required before public launch
- H2, M3, M6, M7
- M5 demo-visibility flag
- N3: validate consent versions in the trigger
- N7
- Cloud tasks, including setting the cloud Auth password rule to min length 8 with no character requirement
- Test hygiene: N8

---

# Launch fixes (branch fix/launch, 2026-12-07)

Not yet reviewed by the `reviewer` agent.

| Item | Fix |
|---|---|
| H2 | GoTrue Password Verification Attempt hook `hook_password_verification_attempt`: 5 failures / 15 min per account, also for direct `/auth/v1/token`. On locally; hosted project must enable it in the dashboard (plan-dependent, see deploy.md 2.7). |
| M3 | `enforce_insert_rate_limit` BEFORE INSERT triggers (posts, comments, messages incl. teen DMs, reports, listings, context notes, note ratings, teen posts/comments/groups). Same windows as `LIMITS`; PT429 → HTTP 429; services map it to RATE_LIMITED. |
| M5 | `demo_content` flag (off): `can_see_user`, restrictive policies on profiles/outlets/articles/context notes, `scam_public`. Seed turns it on, clear turns it off. |
| M6 | Daily purge also clears `outlet-docs` (decided outlets, orphan uploads past max age) via `outlet_docs_due`; expired ID requests notify the user (`system` / `verification_expired`). |
| M7 | Verification, scam, outlets, teen queues are cursor lists with "load more" (new `/api/admin/*` list routes). Locked-users list stays a fixed list. |
| N3 | `consent_versions` table + trigger on `consents`; drift test against `src/config/consent-versions.ts`. Found and fixed: outlets service used a stale hardcoded version. |
| N7 | Password max is 72 UTF-8 bytes (form + server); `pwned` and GoTrue's 72-byte error get their own messages. |
| N8 | `parent-link-fns` cleanup uses `dropUser`. |

Also: product renamed to **truthlemma** (`APP_NAME`, package name); public `/pitch` deck.

Results: lint, typecheck, build, check:lines (1139), secret scan clean; unit 779 passed; RLS 622 passed (clean reset);
E2E full run 232 passed, 1 flaky (`admin-ops` ban test, 1 of 6 repeats, ban code untouched, no server errors).
