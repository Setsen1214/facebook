# 01 — Brainstorm: microblog look-alike (Truth-Social-style layout, original brand)

Status: STEP 1 output. Waiting for the user's choice.

## 1. What exists today (from code and docs)

The data model is already microblog-shaped. The Facebook feel comes mostly from visuals and extra modules.

- **Follows.** Main uses one-way follows (`m2_follows`). No "friends" in Main. Friend lists and groups exist only in the teen space.
- **Posts** (`m2_posts.sql`): max 2000 chars; `repost_of` already works as a quote post (`RepostBox`, optional body); counters `like_count`, `comment_count`, no `repost_count`; 15-minute edit window; `kind` column (post / supplier / partner / employee).
- **Hashtags.** `hashtags` + `post_hashtags` filled by trigger. No trending function yet.
- **Comments.** Separate table, max 1000 chars, one level of replies.
- **Feed.** `feed_page()` ranks followed authors first (tier 0), then everyone else, newest first. Spec non-goal: "no engagement-based ranking".
- **Layout.** `MainFrame` = top header, 224px sidebar with emoji icons, `max-w-5xl` body. Feed column `max-w-xl`. Posts are rounded white cards on `bg-gray-50`. No right column. `BottomNav` with "More" on mobile.
- **Theme.** `brand` = `#1d4ed8` in `tailwind.config.ts`. `globals.css` defines only 2 CSS variables. 645 hardcoded `bg|text|ring|border-(blue|gray)-N` uses across 207 files — main cost of any reskin and of dark mode.
- **Other modules:** Market, Deals, Trust, Scam check, News with context notes, Directory/Businesses, Invites, Teen space, Admin queues.
- **Name.** `APP_NAME` in `src/config/site.ts` = placeholder "Бодит". UI is Mongolian-only (`src/lib/i18n/mn/*`).
- **Status.** Review round 3 = SHIP. Stable, RLS-tested.

## 2. Brand: original, inspired by the pattern only

**Do not use:** the name "Truth Social" / "Truth"; "Truths" / "ReTruth" as feature names; their logo, "T" mark, exact purple, or artwork; "Үнэн" (translates their mark, also a historical newspaper title); "Жиргээ" (X vocabulary).

**Name ideas (check trademark and domain):**
- **Цуурай / Tsuurai** ("echo"). Post = "цуурай", repost = "дахин цуурайтах".
- **Чимээ / Chimee** ("sound, buzz").
- **Keep "Бодит"** ("real"). Fits the ID-verified concept.

**Palette "Steppe Indigo":**

| Token | Value |
|---|---|
| Primary | `#3F3CBB` |
| Primary hover | `#332FA0` |
| Accent | `#E8A33D` (saffron/gold) |
| Light surfaces | `#FFFFFF` / `#F6F6FB` |
| Dark surfaces | `#0E1024` / `#171A33` |
| Text | `#0F1226` / `#E7E8F5` |
| Muted | `#5B5F7A` |

- All text/background pairs must pass WCAG AA; `@axe-core/playwright` checks stay.
- Icons: open-source set (e.g. Lucide, ISC) instead of emoji in `src/lib/nav.ts`.

## 3. Target UX pattern

- **Left rail:** logo, Home, Explore/Search, Notifications, Messages, Profile, "More" (Market, News, Directory, Scam check, Settings), big "Post" button. Icons-only on tablet.
- **Center column (~600px):** sticky header with "Following" / "Everyone" tabs (chronological); inline composer with char counter ring; flat list with dividers, not cards; action row reply / repost-quote menu / like / share with counts.
- **Right rail (lg+):** search box, "Trending" hashtags, "Who to follow".
- **Post detail page** `/p/[id]` with reply thread.
- **Profile:** banner + avatar, following/follower counts and lists, tabs Posts / Replies / Media / Likes.
- **Mobile:** keep `BottomNav` (Home, Search, Notifications, Messages, More) + floating "Post" button.

## 4. Must keep, whatever the approach

- **RLS** on every table, plus `can_see_user`, block, mute, `is_verified` gates. Only verified, active Main users post/reply/repost.
- **Teen space** fully separate. Trending, who-to-follow, search never show teen accounts/content, or adults to teens. RLS test per new function.
- **Consents and PDPL.** Export (`/api/me/export`) includes every new table. Every new table added to the `fn_anonymize_*` chain.
- **Moderation.** Reports and queue cover new content types. Hidden/removed posts leave trending and counts.
- **Rate limits.** Currently 20 posts/hour — user decision.
- **Demo seed.** `is_demo` rows excluded from trending and suggestions. Seed updated to look like a microblog.
- **Existing modules** (Admin MFA, audit log, verification, Market, Scam, News, context notes) stay; reskinned, moved under "More" unless dropped.
- **Rules:** "no engagement-based ranking" non-goal; 100-line rule; one component/hook/service/route per file; Mongolian i18n per feature; STRUCTURE.md request flow.
- **Next.js:** non-standard version. Spec writer reads `node_modules/next/dist/docs/` before layout/route changes.

## 5. Approaches

### A. Reskin only — effort M
- Semantic tokens: CSS variables in `globals.css`, mapped in `tailwind.config.ts` (`bg-surface`, `text-fg`, `text-muted`, `border-line`, `brand`, `accent`).
- Replace 645 hardcoded colour classes with tokens.
- New three-column `MainFrame` with `LeftRail`, `RightRail`, `ComposeFab`. Flat `PostCard`, icon action row, new brand/name.
- Right rail uses existing data only: search, latest News headlines, verify link.

Pros: no migrations, no RLS risk, fastest visible change, cheap dark mode afterwards.
Cons: still behaves like the old app (comment drawer, no trending, no who-to-follow, no post page, 2000-char limit).
Risks: token sweep touches ~207 files (merge conflicts); AA contrast regressions.

### B. Reskin + microblog features on current schema — effort L (recommended)
Everything in A, plus additive changes:
- **Char limit** for new posts (e.g. 500) via trigger on insert/edit or `NOT VALID` check; old rows stay valid. Composer counter ring.
- **Repost vs quote.** Empty body = plain repost ("Reposted by X", undo, one per user per post via partial unique index). Body = quote. Add `repost_count` + counter trigger.
- **Post detail page** `/p/[id]`: comments rendered as a reply thread; `comments` table stays. Reply limit may rise to the post limit.
- **`trending_hashtags()`** (security definer, stable): distinct visible, non-demo Main authors per tag over 24h; only tags with ≥3 authors; hourly pg_cron rollup.
- **`who_to_follow()`**: verified Main users not followed/blocked/muted and visible; ordered by "followed by people you follow", then newest verified.
- **Profile:** counts, lists, tabs, optional banner in the `avatars` bucket pattern.
- **Feed tabs:** "Following" (followed only) and "Everyone", both chronological, `feed_page` variant.
- **Nav:** Market, News, Directory, Scam check move under "More".

Pros: feels like a real microblog; ~6–10 small additive migrations; reuses tables, RLS helpers, report queue, tests; phaseable.
Cons: more work; each new SQL function needs RLS/teen/block tests and export/anonymize updates.
Risks: trending leak or gaming (mitigated by author threshold, exclusions, rate limit); trending vs "no engagement ranking" non-goal — user must accept it as an aggregate that never reorders the feed; edit rule for old posts under new limit must be clear.

### C. Full pivot with schema migration — effort XL
- Replies become posts (`in_reply_to`, `root_id`), migrate and drop `comments`. Unlimited depth, bookmarks, pinned posts, lists.
- Drop/archive Market, Deals, Trust, Scam, Directory, Businesses, maybe News. Restructure/remove teen space.
- Rewrite feed/search functions and RLS test matrix.

Pros: cleanest X-style model.
Cons/risks: discards a stable SHIP codebase graded on parts 1–4 and 8; migration risk on comments, notifications, reports, moderation_actions refs; big RLS test churn; breaks class brief; unlikely to fit the 2027-02-11 demo date.

## 6. Recommendation

**B, in 2 shippable phases.**
- **Phase 1 = A:** tokens, dark-mode-ready theme, three-column frame, flat post card, new brand.
- **Phase 2:** char limit + counter, repost vs quote + `repost_count`, `/p/[id]` thread, trending + who-to-follow, profile counts/tabs, Following/Everyone tabs.

Why: schema already has follows, `repost_of`, hashtags, likes, follow-ordered feed. Gap is mostly UI + 2 read-only SQL functions + 1 counter. C costs too much; A alone won't feel like the target.

File-plan notes (100-line rule): `LeftRail.tsx`, `RightRail.tsx`, `TrendingList.tsx`, `WhoToFollow.tsx`, `ComposeFab.tsx`, `CharCounter.tsx`, `FeedTabs.tsx`, `PostThread.tsx`, `RepostMenu.tsx`; hooks `useTrending.ts`, `useSuggestions.ts`; services `trending.service.ts`, `suggestions.service.ts`; routes `app/api/trending/route.ts`, `app/api/suggestions/route.ts`; theme tokens in `src/lib/theme.ts` or CSS variables only.

## 7. Questions for the user (defaults in parentheses)

**Branding**
1. App name: "Цуурай", "Чимээ", keep "Бодит", or other? Mongolian words for post and repost? (Цуурай; post = "цуурай", repost = "дахин цуурайтах")
2. "Steppe Indigo" palette OK? (yes)
3. Logo: text wordmark or original icon mark? (wordmark)
4. Dark mode: system, manual toggle, or both? (both, light default)

**Scope**
5. Approach A, B or C? (B)
6. Market, Deals, Scam check, News, Directory, Businesses: keep under "More", feature-flag, or remove? (keep under "More")
7. Teen space: new look only, or unchanged? (new look only; no trending/who-to-follow for teens)
8. Extras beyond B: bookmarks, pinned post, share link, profile banner? (banner + share link)

**Posts**
9. Char limit for new posts: 280, 500 or 1000? Old posts up to 2000 stay. (500)
10. Replies: keep comments table shown as thread, or real posts (= C)? (keep comments table)
11. Plain repost with undo, separate from quote? (yes)
12. Raise post rate limit from 20/hour? (30/hour)

**Discovery**
13. Trending OK if it never reorders the feed? Window and min authors? (yes; 24h; ≥3 authors; demo/hidden/teen excluded)
14. Who-to-follow: by people you follow, or newest verified only? (people you follow first, then newest verified)
15. Default feed tab: Following or Everyone? (Following)

**Process**
16. Demo date 2027-02-11 still applies? Ship phase 1 before phase 2? (yes, yes)
