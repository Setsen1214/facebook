# 02 - Spec (data): tables, RLS, storage, SQL functions

Part of `02-spec.md`. Conventions:
- Every table in `public` has RLS enabled and `force row level security`. No table is readable by `anon` unless stated.
- Every table has `id uuid pk default gen_random_uuid()` (unless noted), `created_at timestamptz default now()`. Demo-able tables add `is_demo boolean not null default false`.
- One migration file per table plus its policies, named `<timestamp>_<m>_<table>.sql`, each under 100 lines. Functions in `<timestamp>_<m>_fn_<name>.sql`. Extensions and enums in `m0_*`.
- `profiles.id` equals `auth.users.id` but has no foreign key, so anonymization can delete the auth user and keep the tombstone (R14).
- "Staff" = moderator or admin. "Owner" = `auth.uid() = <owner column>`.
- Writes that must not come from clients (roles, verified state, counters) have no insert/update policy; only security-definer functions or the service role write them.

## 1. Helper SQL functions (M0, security definer, `set search_path = public`, execute to authenticated)

| Function | Returns | Rule |
|---|---|---|
| `has_role(r text)` | bool | `user_roles` row for `auth.uid()` equals r (admin implies moderator) |
| `is_staff()` | bool | `has_role('moderator')` |
| `my_space()` | text | `profiles.space` of caller (`teen` or `main`) |
| `is_verified(uid uuid)` | bool | `verifications.verified` and not locked |
| `is_blocked_between(a uuid, b uuid)` | bool | block row in either direction |
| `is_parent_of(p uuid, t uuid)` | bool | `parent_links.status='approved'` and parent verified |
| `is_active(uid uuid)` | bool | no active sanction, not deleted |
| `check_rate_limit(scope text, subject text, window_sec int, max int)` | jsonb `{allowed, remaining, retry_after_sec}` | Fixed window upsert on `rate_limits`. For `authenticated` callers `subject` is forced to `auth.uid()::text`. Execute granted to `authenticated` and `service_role`. Anonymous actors use the service client with hashed subject. |
| `promote_teens()` | int rows moved | See section 7 |
| `compute_trust_score(uid)` | jsonb `{score, parts[]}` | See section 7 |
| `note_bridge_status(note_id)` | text `shown`, `needs_more`, `hidden` | See section 7 |
| `feed_page(limit, cursor_tier, cursor_ts, cursor_id)` | setof post | Followed first, then newest, excludes blocked and muted |
| `user_age(birthdate)` | int | Whole years, uses Asia/Ulaanbaatar date |
| `refresh_metrics()` | void | Rebuilds `metrics_daily` |

## 2. M0 tables

| Table | Key columns | Owner | RLS |
|---|---|---|---|
| `rate_limits` | `key text`, `window_start`, `count` (pk key+window_start) | system | No policies. No grants to anon/authenticated. Only the security-definer function writes. |
| `feature_flags` | `name text pk`, `enabled bool`, `updated_by` | admin | Select: authenticated. Insert/update/delete: none (service role via admin service with audit). |
| `is_feature_on(flag_name)` (fn) | security definer, returns boolean only | system | Execute granted to anon, authenticated and service_role (accepted in M0: returns only a boolean, so anonymous flows such as register can check a flag without table access). |

## 3. M1 tables (auth, growth, verification, admin basics)

| Table | Key columns | Owner | RLS summary |
|---|---|---|---|
| `profiles` | `id` (= auth uid), `handle` unique, `display_name`, `avatar_path`, `bio`, `city`, `space` (teen/main), `status` (active/suspended/banned/deactivated/deleted), `is_demo`, `deleted_at` | user | Select: owner; or both in `main` and not blocked and not banned (staff select all). Teen rows: owner, linked parent, staff only (teens are shown via `teen_profiles`). Insert: only by auth trigger. Update: owner, columns `display_name, avatar_path, bio, city` only (column grants); `space`, `status`, `handle` change only via functions. Delete: none. |
| `profile_private` | `user_id pk`, `birthdate date` (not null), `ref_source text`, `last_login_at` | user | Select: owner, staff (admin only for birthdate via view `profile_private_staff`). Insert: auth trigger. Update: none for birthdate (immutable, trigger blocks); `last_login_at` by function. Trigger rejects age under 13 on insert. Teen-space users' row also readable by `is_parent_of`. |
| `user_roles` | `user_id pk`, `role` (user/moderator/admin), `granted_by`, `granted_at` | system | Select: owner (own row), staff. Insert/update/delete: none (service role). |
| `consents` | `user_id`, `kind`, `version`, `granted_at` | user | Insert: owner, own id only. Select: owner, admin. No update/delete (anonymization deletes at the service level). |
| `sources` | `slug` unique `[a-z0-9-]{2,40}`, `label`, `kind` (campaign/qr/invite), `owner_id` null, `is_demo`, `active` | admin | Select: anon (slug, label only through view `sources_public`); all columns staff. Write: admin only. |
| `source_visits` | `source_id`, `day date`, `count int` (pk source+day) | system | No direct access. Incremented by function `record_source_visit(slug)` (security definer, callable by anon via service client). Aggregated through `stats_public` view. |
| `waitlist_entries` | `email citext unique`, `ref_source`, `consent_version`, `is_demo` | visitor | Insert via service client after rate limit. Select: admin. No update. Delete: admin. |
| `verifications` | `user_id pk`, `verified bool`, `verified_at`, `reviewer_id`, `method` (manual_id), `reason text`, `rejection_count int default 0`, `locked bool` | system | Select: owner (own row), staff. Writes: none (function `decide_verification`). Badge reads use view `verified_public(user_id)` (no reason). |
| `verification_requests` | `user_id`, `status` (pending/approved/rejected/expired), `front_path`, `selfie_path`, `submitted_at`, `decided_at`, `reviewer_id`, `reason_code` (blurry/mismatch/expired/other/duplicate), `reason_note`, `flagged_duplicate bool` | user | Select: owner (status only through view hiding paths), staff. Insert: owner when verified is false, not locked, no pending row (unique partial index), consent logged. Update: none (function). Paths nulled at decision. Reviewer cannot equal `user_id` (check in function). |
| `id_hashes` | `hmac bytea unique`, `user_id unique`, `created_at` | system | No policies. Insert by `decide_verification` only. Retained while the user is verified; deleted on anonymization. |
| `user_sanctions` | `user_id`, `kind` (suspend/ban), `reason`, `starts_at`, `ends_at`, `created_by`, `lifted_by`, `lifted_at` | admin | Select: owner (kind, reason, ends_at), staff. Write: none (admin service via function with audit). |
| `admin_audit_log` | `actor_id`, `action`, `target_type`, `target_id`, `details jsonb` (no PII), `created_at` | system | Select: admin. Insert: function `write_audit()` only. No update/delete. |
| `admin_sessions` | `user_id pk`, `last_seen_at`, `aal2_at` | system | No client access. Read/written by middleware through service client. |
| `user_activity_days` | `user_id`, `day date` (pk both), `is_demo` | system | Select: owner only (M6, for the data export). No client writes. Written by function `touch_activity()` once per user per day at session refresh. Used for D1/D7 and activity metrics. |
| `account_deletion_requests` | `user_id pk`, `requested_at`, `cancelled_at`, `anonymized_at` | user | Select/insert: owner. Cancel (set `cancelled_at`) by owner within 30 days. Anonymize by cron. |

Views: `sources_public`, `stats_public` (totals, per-source counts with min-3 rule), `verified_public`.

## 4. M2 tables (Main network)

| Table | Key columns | Owner | RLS summary |
|---|---|---|---|
| `follows` | `follower_id`, `followee_id` (pk both) | follower | Select: follower, followee, staff. Insert/delete: follower, both `main`, not blocked, followee active. Cannot follow self. |
| `blocks` | `blocker_id`, `blocked_id` | blocker | Select: blocker only. Insert/delete: blocker. Insert removes follows both ways (trigger). |
| `mutes` | `muter_id`, `muted_id` | muter | Owner only, all verbs. |
| `categories` | `kind` (business/listing), `slug`, `name_mn`, `sort`, `active` | admin | Select: authenticated. Write: admin via service with audit. |
| `businesses` | `owner_id`, `name`, `category_id`, `city`, `bio`, `avatar_path`, `contact_kind` (message/email/phone_link), `contact_value`, `status`, `is_demo` | user | Select: authenticated main users when `status='visible'`, owner, staff. Insert: verified owner, trigger limits 3 per owner. Update/delete: owner, staff (status only). Contact value shown only if owner opts in. |
| `business_products` | `business_id`, `name`, `price_mnt int`, `image_path`, `description` | business owner | Select: as business. Write: business owner. |
| `posts` | `author_id`, `business_id` null, `kind` (post/supplier/partner/employee), `body` (max 2000), `repost_of` null, `status` (visible/hidden/removed), `moderation_reason`, `like_count`, `comment_count`, `is_demo` | user | Select: authenticated main, status visible, not blocked, author not banned; owner always sees own; staff all. Insert: verified owner, `main`, active; `repost_of` must be visible. Update: owner edits body within 15 min (sets `edited_at`); status only by staff function. Delete: owner (soft: status removed). Counters updated by triggers. |
| `post_images` | `post_id`, `path`, `position` (0-3) | post author | Select as post. Insert: author, max 4 per post (trigger). Delete: author. |
| `hashtags` | `tag citext unique` | system | Select: authenticated. Write: trigger on posts. |
| `post_hashtags` | `post_id`, `tag_id` | system | Select as post. Written by trigger. |
| `comments` | `post_id`, `author_id`, `parent_id` null, `body` (max 1000), `status` | user | Select: as parent post and not blocked. Insert: verified, `main`, parent post visible, `parent_id` must reference a top-level comment (trigger enforces 1 reply level). Delete: owner, post author, staff. |
| `likes` | `user_id`, `target_type` (post/comment), `target_id` | user | Select: owner (counts via counters). Insert/delete: verified owner, target visible. Unique per user per target. |
| `conversations` | `user_lo`, `user_hi` (check lo<hi, unique), `kind` (main/market/teen), `created_by`, `last_message_at` | participants | Select: participants. Insert: through function `open_conversation(other)`: both verified, both age 16+, `main`, not blocked, and the 16-17 rule (AC-M2-22). Teen conversations only for accepted `teen_friendships`. No update/delete. |
| `messages` | `conversation_id`, `sender_id`, `body` (max 2000), `image_path`, `read_at`, `deleted_at` | sender | Select: participants of the conversation (RLS via `conversations`), no staff access except through reports attaching a snapshot. Insert: sender is participant, not blocked, sender verified (main) or accepted friend (teen), sender active. Update: recipient may set `read_at` only (column grant + policy); sender may set `deleted_at`. Realtime enabled. |
| `notifications` | `user_id`, `type` (follow/like/comment/reply/mention/message/repost/verification/report_outcome/deal/review/system), `actor_id`, `target_type`, `target_id`, `read_at` | recipient | Select/update (`read_at`): owner. Insert: triggers/functions only. Realtime enabled. |
| `reports` | `reporter_id`, `target_type` (post/comment/profile/business/message/listing/article/note/teen_post/teen_group/scam), `target_id`, `reason` (spam/harassment/scam/impersonation/minor_safety/hate/other), `note`, `priority` (normal/high/urgent), `status` (open/upheld/dismissed), `decided_by`, `decision_reason`, `snapshot jsonb` | reporter | Insert: any active authenticated user, own id; rate limited. Select: reporter (own, status only), staff. Update: staff via function. Teen-space targets and `minor_safety` get priority urgent via trigger. |
| `moderation_actions` | `target_type`, `target_id`, `action` (hide/remove/restore), `reason`, `actor_id`, `report_id` | system | Select: staff; the content owner sees reason via the target row. Insert: function `moderate_content()` with audit. |
| `search_index` helpers | GIN trigram indexes on `profiles.display_name, handle`, `posts.body`, `businesses.name` | - | Not a table. Search functions respect the same RLS (security invoker). |

## 5. M3 tables (marketplace, trust, scam)

| Table | Key columns | Owner | RLS summary |
|---|---|---|---|
| `listings` | `seller_id`, `title`, `price_mnt int >=0`, `category_id`, `city`, `condition` (new/like_new/used/for_parts), `description`, `status` (active/sold/hidden/removed), `is_demo` | seller | Select: authenticated main, active, not blocked; seller; staff. Insert: verified seller, active, `main`. Update: seller (not `hidden/removed`); staff hide via function. |
| `listing_images` | `listing_id`, `path`, `position` (0-5) | seller | As listing. Max 6 (trigger). |
| `deals` | `listing_id`, `seller_id`, `buyer_id`, `seller_confirmed_at`, `buyer_confirmed_at`, `completed_at` | participants | Select: participants, staff. Insert: buyer (through function `start_deal`, requires an existing conversation with the seller, buyer verified). Update: each party sets only own confirmation (function). `completed_at` set when both confirm. |
| `reviews` | `deal_id`, `author_id`, `subject_id`, `stars 1-5`, `body` (max 1000), `is_demo` | author | Select: authenticated main. Insert: deal participant, deal completed, one per author per deal (unique), subject is the counterparty. No update. Delete: staff via moderation. |
| `trust_scores` | `user_id pk`, `score 0-100`, `breakdown jsonb`, `computed_at` | system | Select: authenticated main. Written by `compute_trust_score` triggers (on review, deal, upheld scam, verification). |
| `scam_reports` | `reporter_id`, `subject_kind` (username/phone/profile), `subject_username` null, `subject_profile_id` null, `subject_phone_hmac bytea` null, `scam_type` (fake_listing/non_delivery/fake_payment/impersonation/other), `description`, `status` (open/upheld/dismissed), `decided_by`, `decision_reason`, `decided_at`, `is_demo` | reporter | Insert: verified reporter, consent, rate limited. Select: reporter (own), staff. Public view `scam_public` returns upheld only, no reporter, no phone, no evidence. Update: staff function. At least one evidence image required (check in function). |
| `scam_evidence` | `report_id`, `path` (private bucket) | reporter | Select: reporter, staff. Insert: reporter on own open report, max 5. |
| `scam_responses` | `report_id`, `author_id` (the accused profile), `kind` (response/appeal), `body`, `status` (open/accepted/rejected), `decided_by` | accused | Insert: accused owner of `subject_profile_id`, only for upheld reports; or an unauthenticated phone/username subject is not supported in v1 (must have account). Select: accused, staff; the accepted-or-pending response text is shown in `scam_public`. Update: staff function. |

## 6. M4 tables (news)

| Table | Key columns | Owner | RLS summary |
|---|---|---|---|
| `outlets` | `name`, `slug` unique, `description`, `cert_path` null, `status` (pending/approved/rejected/suspended), `applicant_id`, `decided_by`, `decision_reason`, `is_demo` | applicant | Select: authenticated when approved; applicant; staff. Insert: verified applicant with consent; max 1 pending per user. Update: staff via function; `cert_path` nulled at decision. |
| `outlet_members` | `outlet_id`, `user_id`, `role` (owner/author) | outlet | Select: authenticated. Insert: staff on approval (owner); owner adds authors. |
| `articles` | `outlet_id`, `author_id`, `author_name`, `title`, `body`, `published_at`, `status` (published/hidden), `is_demo` | outlet members | Select: authenticated, published. Insert/update: outlet member of an approved outlet. Edit after publish only via function `edit_article()`, which requires a correction summary and writes `article_corrections`. Delete: none (staff hide). |
| `article_sources` | `article_id`, `label`, `url` (http/https only, check) | as article | As article. At least 1 required at publish (function check). |
| `article_corrections` | `article_id`, `editor_id`, `summary`, `before_hash`, `corrected_at` | system | Select: authenticated. Insert: only through `edit_article()`. No update/delete. |
| `outlet_follows` | `user_id`, `outlet_id` | user | Owner only. |
| `context_notes` | `article_id`, `author_id`, `body` (max 800), `status` (visible/hidden), `is_demo` | author | Select: author sees own always; others see only where `note_bridge_status = 'shown'`; staff all. Verified users may also read notes that are not yet shown (`needs_more`), so they can rate them; notes past the `hidden` threshold are visible only to their author (and staff). Insert: verified author, one per user per article. |
| `note_ratings` | `note_id`, `rater_id`, `helpful bool` | rater | Select: owner, staff. Insert/update: verified rater, not the note author. Unique per rater per note. |
| `note_rater_clusters` | `rater_id pk`, `cluster smallint (0/1)`, `ratings_count`, `computed_at` | system | No client access. Written by the cron service. |

## 7. M5 tables (teen space, behind flag `teen_space`)

All teen tables: RLS requires `my_space() = 'teen'` for teen access, or `is_parent_of` for parent views as stated, or staff. No policy lets `main` users read teen rows. Teen rows never join to `profiles` for display.

| Table | Key columns | Owner | RLS summary |
|---|---|---|---|
| `teen_profiles` | `user_id pk`, `display_name`, `avatar_path`, `hobbies text[]` (max 10), `handle_code` unique (8 chars), `approved_at` | teen | Select: owner; accepted teen friends; members of a shared teen group; linked parents; staff. Update: owner, columns display_name, avatar, hobbies. No bio, city, birthdate here. |
| `parent_links` | `teen_id`, `parent_id` null, `parent_email_hash`, `token_hash`, `status` (invited/accepted/approved/rejected/revoked/expired), `birthdate_attested bool`, `approved_at`, `expires_at` (7 days) | teen | Select: teen, the parent (after acceptance), staff. Insert: teen via function (max 2 active per teen, parent max 5 teens, parent must be verified and 18+). Update: parent via function `respond_parent_link`. Raw parent email is not stored, only a hash plus a one-time token hash; the email is sent from the action and not persisted. |
| `teen_friendships` | `user_lo`, `user_hi`, `requested_by`, `status` (pending/accepted/declined/removed) | teens | Select: the two teens, their linked parents (read-only), staff. Insert: teen requesting; both `teen`, both approved, not blocked, discovered by handle code or shared group. Update: other party accepts or either removes. Parent may remove through function. |
| `teen_blocks` | `blocker_id`, `blocked_id` | teen | Owner only. |
| `teen_groups` | `name`, `kind` (hobby/homework), `description`, `created_by`, `status` (pending/active/rejected), `is_demo` | teen | Select: active groups to approved teens (discoverable inside the teen space); pending to creator and staff. Insert: approved teen. Status to active only by staff (pre-moderation). |
| `teen_group_members` | `group_id`, `user_id`, `role` | teen | Select: members. Insert: approved teen joins active group; owner self-leave. |
| `teen_posts` | `author_id`, `group_id` null, `kind` (lifestyle/hobby/homework), `body`, `status` (pending/visible/hidden/removed), `moderation_reason`, `is_demo` | teen | Select: visible posts to approved teens who are friends of the author or members of the group; author; linked parents of the author (read); staff. Insert: approved teen. Text posts start `visible`; posts with images start `pending`. Update: staff approve via function. |
| `teen_post_images` | `post_id`, `path` (private `teen-media`), `position` (max 4) | teen | As post. |
| `teen_comments` | `post_id`, `author_id`, `body` | teen | As post visibility. Insert: approved teen who can see the post. |
| `teen_settings` | `teen_id pk`, `friend_requests_allowed bool`, `group_join_allowed bool`, `dm_allowed bool`, `updated_by` | parent/teen | Select: teen, parents. Update: linked parent (all columns); teen may only tighten. |
| `teen_signup_state` | single row, `count`, `cap` | system | No client access; checked in registration function. |

Teen DMs reuse `conversations` and `messages` with `kind='teen'`. Policy: a teen conversation requires an accepted `teen_friendships` row, both teens approved, and `dm_allowed`. Parents have no select policy on teen `messages` (tested). Staff access only through a report snapshot.

## 8. M6 tables

| Table | Key columns | Owner | RLS summary |
|---|---|---|---|
| `invite_links` | `owner_id`, `source_id`, `code` (slug `invite-<short id>`), `created_at` | owner | Select: owner (with joined count via view `invite_stats`). Insert: through `create_invite()`, requires verified, max 5 per user, not demo. No delete. |
| `metrics_daily` | `day`, `signups`, `verified`, `posts`, `active_users`, `d1_return`, `d7_return`, `open_reports` (rollup) | system | Select: staff. Written by `refresh_metrics()`. Excludes `is_demo`. |

`invite_stats` view: joined count equals profiles whose `profile_private.ref_source = invite_links.code`, `is_demo = false`.

## 9. Storage buckets

| Bucket | Public | Limit and mime | Path | Policies |
|---|---|---|---|---|
| `avatars` | read public | 1 MB, jpeg/png/webp | `<uid>/<uuid>.webp` | Insert/update/delete: owner folder. Select: public. |
| `media-public` | read public (unguessable paths) | 4 MB, jpeg/png/webp | `<kind>/<uid>/<uuid>.webp` (kinds: posts, listings, products, news) | Write: owner folder and verified. Delete: owner, staff. Removal of content deletes the object. |
| `dm-media` | private | 4 MB | `<conversation_id>/<uuid>.webp` | Select/insert: conversation participants. Signed URLs 10 min. |
| `id-docs` | private | 4 MB | `<uid>/<request_id>/{front,selfie}.jpg` | Insert: owner, own folder, only when a pending request exists for that id. Select: owner no (write-only), staff via service signed URL with audit. Delete: service only. Purged at decision and by cron. |
| `scam-evidence` | private | 4 MB | `<report_id>/<uuid>.webp` | Insert: reporter of the report. Select: reporter, staff. |
| `outlet-docs` | private | 4 MB, plus pdf | `<outlet_id>/cert.<ext>` | Insert: applicant. Select: staff via audited signed URL. Deleted at decision. |
| `teen-media` | private | 4 MB | `<uid>/<uuid>.webp` | Select: same visibility as `teen_posts` (policy via join). Insert: owner approved teen. Signed URLs 10 min. |

Storage policies are tested in `tests/rls/storage.test.ts` (owner, other, staff, anon).

## 10. SQL function specs

### 10.1 `check_rate_limit(scope, subject, window_sec, max)`
Key is `scope || ':' || subject`. Fixed window: `window_start = to_timestamp(floor(extract(epoch from now()) / window_sec) * window_sec)`. Upsert increments `count`. Returns `allowed = count <= max`. For login, only failures are counted: the action calls `check_rate_limit('login_fail', ...)` with `max` and checks the count read-only before sign-in (function `peek_rate_limit`), and increments after a failure. Cooldown: once failures reach 5 in the window, `retry_after_sec` equals the time left in the window and the account/IP stays blocked even if the correct password is entered. Success clears the email key.

### 10.2 `promote_teens()`
For each `profiles` row with `space='teen'` and `user_age(birthdate) >= 16`, in one transaction: set `space='main'`; delete rows from `teen_profiles` display data after copying `display_name` and `avatar_path` to `profiles`; set `parent_links.status='revoked'` with reason `promoted`; convert `teen_friendships` accepted rows to mutual `follows` only when both users are `main` (otherwise leave a pending conversion handled on the second user's promotion); remove teen group membership and teen conversations become read-only archive visible only to the two users (kept 30 days, then purged); verification state stays false so the user must verify to post; insert notification `system`. Returns the count. It is idempotent. Called by pg_cron daily and by `touch_login()` for the logging-in user.

### 10.3 `compute_trust_score(uid)`
Base 50. Parts (each returned with a label for the explanation, shown publicly):
- Verified identity: +10.
- Completed deals: +2 each, cap +20.
- Reviews received (needs 3 or more): +(average stars - 3) x 5, range -10 to +10.
- Account age 90 days or more: +5.
- Upheld scam reports against the user: -20 each, cap -60.
- Open or rejected appeal does not change the score.
Result clamped 0-100. `lib/trust-explain.ts` renders the breakdown in Mongolian from the same JSON. A unit test checks the SQL and TS agree on fixtures.

### 10.4 `note_bridge_status(note_id)`
Reads `note_ratings` joined to `note_rater_clusters` (raters with `ratings_count >= 5`). For each cluster c compute `helpful_c` and `total_c`. Status `shown` when `helpful_0 >= 3`, `helpful_1 >= 3`, `helpful_0/total_0 >= 0.6` and `helpful_1/total_1 >= 0.6`. `hidden` when total ratings at least 10 and not shown. Otherwise `needs_more`. Clusters come from the daily cron: build a rater by note matrix (helpful = 1, not helpful = -1, missing = 0) over notes of the last 90 days, run deterministic 2-means (seed with the two raters of lowest cosine similarity, 20 iterations) in `lib/bridging.ts` (pure, unit tested). Cold start: raters under 5 ratings are unclustered, so no note shows until real raters exist. Demo seed provides rated notes for each cluster.

### 10.5 Others
- `decide_verification(request_id, decision, reason_code, reason_note, register_number)`: staff only, not own request. On approve: HMAC computed in the service (pepper not in the DB) and passed as `bytea`; function inserts `id_hashes` (unique violation sets `flagged_duplicate` and aborts approve), sets `verifications`, nulls image paths, audit row. On reject: increments `rejection_count`; at 3 sets `locked`. The service deletes the Storage objects right after the function succeeds; failure of deletion is retried by cron.
- `moderate_content(target_type, id, action, reason)`: staff only, updates status, writes `moderation_actions` and audit, notifies owner with the reason.
- `touch_activity()`, `touch_login()`: write `user_activity_days`, `last_login_at`, call `promote_teens` for self.
- `create_invite()`, `start_deal()`, `open_conversation()`, `respond_parent_link()`, `edit_article()`, `write_audit()`, `record_source_visit()`, `anonymize_user(uid)`.
- `anonymize_user(uid)`: sets `display_name='Устгагдсан хэрэглэгч'`, clears bio/city/avatar, `handle='deleted-<short>'`, `status='deleted'`; sets bodies of posts, comments and messages to tombstones; keeps `reviews`, `scam_reports` (reporter id replaced by a tombstone uuid), and `admin_audit_log` (ids only); keeps `consents` rows (user id replaced by a tombstone uuid) for 1 year as legal proof, after which the metadata cron purges them; deletes `profile_private`, `waitlist_entries` by email, `follows`, `likes`, `notifications`, `id_hashes`; the service then deletes the auth user and storage folders.
- `anonymize_user` ban-evasion rule (M1 decision 2): if the user has an active ban or any sanction that was not lifted (upheld), `user_sanctions` rows and the `id_hashes` row are kept, re-keyed to the tombstone uuid (sanction `reason` replaced, so no PII beyond the HMAC), so a later verification with the same register number is detected as a duplicate of a banned identity. Legal basis: legitimate interest in fraud prevention (in scope for the PDPL review OI). Without such a sanction both are deleted as above.

### 10.6 Triggers summary
Auth user insert creates `profiles`, `profile_private`, `user_roles` (user) from signup metadata (birthdate validated server side before signUp and rechecked in the trigger, age under 13 raises); birthdate immutable; like and comment counters; reply-depth check; business limit 3; post image limit 4; listing image limit 6; block removes follows; report priority; hashtag extraction.
