# 03 - Plan (part 2: M3-M6, risks, AC coverage)

Continues `03-plan.md`. Same legend (`U`, `R`, `E`, `GATE`), same rules, same hot-file list. M3-M5 are beta per the cut line; M6 hardening items for shipped parts are required even if M3-M5 slip. Run M3, M4 and M5 in any order after M2 (they share only `src/proxy.ts`, `src/lib/i18n/mn/*` additions and `tests/rls/harness/users.ts`, so do not run two of them in parallel).

---

## M3 Marketplace, trust, scam check (branch `feat/m3-market`)

**Batches:** M3-A T-M3-01..05 (DB, seq) / M3-B T-M3-06..08 (RLS tests) / M3-C T-M3-09..11 (libs, PAR with A and B) / M3-D T-M3-12..14 / M3-E T-M3-15..18 / M3-F T-M3-19..22 / M3-G T-M3-23..25 (PAR with F) / M3-H T-M3-26..28.

- [x] **T-M3-01 Listings tables** — Files: `supabase/migrations/<ts>_m3_{listings,listing_images,trg_listing}.sql` (max 6 images, price >= 0). Deps: M2. Done: `supabase db reset`. AC: AC-M3-01, AC-M3-02.
- [x] **T-M3-02 Deals + reviews** — Files: `supabase/migrations/<ts>_m3_{deals,reviews,fn_start_deal,fn_confirm_deal}.sql`. Do: start needs a conversation and verified buyer; each party confirms once; review only on completed deal. Deps: T-M3-01. Done: `supabase db reset`. AC: AC-M3-05, AC-M3-06.
- [x] **T-M3-03 Trust score** — Files: `supabase/migrations/<ts>_m3_{trust_scores,fn_compute_trust,trg_trust}.sql` (parts and caps per data doc 10.3, recompute on deal, review, upheld scam, verification in the same transaction). Deps: T-M3-02. Done: `supabase db reset`. AC: AC-M3-07, AC-M3-08.
- [x] **T-M3-04 Scam tables + functions** — Files: `supabase/migrations/<ts>_m3_{scam_reports,scam_evidence,scam_responses,views_scam_public,fn_scam}.sql` (upheld-only view without reporter or phone; evidence required; decide and respond functions with audit and notification). Deps: T-M3-01. Done: `supabase db reset`. AC: AC-M3-09, AC-M3-10, AC-M3-11, AC-M3-13, AC-M3-14.
- [x] **T-M3-05 Evidence storage + anonymize v3** — Files: `supabase/migrations/<ts>_m3_{storage_scam_evidence,fn_anonymize_v3}.sql`. Deps: T-M3-04. Done: `supabase db reset && npm run db:types`. AC: AC-M3-16.
- [x] **T-M3-06 Listing/deal RLS tests** — Files: `tests/rls/{listings,listing-images,deals}.rls.test.ts`. Deps: T-M3-02. Done: `R tests/rls/listings.rls.test.ts tests/rls/listing-images.rls.test.ts tests/rls/deals.rls.test.ts`. AC: AC-M3-01, AC-M3-02, AC-M3-05, AC-X-01.
- [x] **T-M3-07 Review/trust RLS tests** — Files: `tests/rls/{reviews,trust-scores}.rls.test.ts`. Do: edit denied, non-counterparty denied, recompute after each event. Deps: T-M3-03. Done: `R tests/rls/reviews.rls.test.ts tests/rls/trust-scores.rls.test.ts`. AC: AC-M3-06, AC-M3-08.
- [x] **T-M3-08 Scam RLS + storage tests** — Files: `tests/rls/{scam-reports,scam-responses,storage-scam-evidence}.rls.test.ts`. Do: anon only reads `scam_public`; open and dismissed never visible; evidence only reporter and staff. Deps: T-M3-05. Done: `R tests/rls/scam-reports.rls.test.ts tests/rls/scam-responses.rls.test.ts tests/rls/storage-scam-evidence.rls.test.ts`. AC: AC-M3-09, AC-M3-11, AC-M3-16, AC-M3-17.
- [x] **T-M3-09 Trust explain** — Files: `src/lib/trust-explain.ts`, `tests/unit/lib/trust-explain.test.ts`, `tests/rls/trust-fixtures.rls.test.ts` (same fixtures through SQL and TS). Deps: T-M3-03. Done: `U tests/unit/lib/trust-explain.test.ts && R tests/rls/trust-fixtures.rls.test.ts`. AC: AC-M3-07.
- [x] **T-M3-10 Phone lib** — Files: `src/lib/phone.ts` (strip spaces, `+976`, dashes; HMAC with `PHONE_HMAC_PEPPER`), `tests/unit/lib/phone.test.ts`. Deps: T-M0-17. Done: `U tests/unit/lib/phone.test.ts`. AC: AC-M3-10.
- [x] **T-M3-11 Market validators + i18n** — Files: `src/server/validators/{market,scam}.schema.ts`, `src/lib/i18n/mn/{market,scam}.ts`, `tests/unit/validators/market.schema.test.ts`. Deps: T-M2-17. Done: `U tests/unit/validators/market.schema.test.ts`. AC: AC-M3-02, AC-M3-09.
- [x] **T-M3-12 Listings service** — Files: `src/server/services/listings.service.ts`, `src/server/db/queries/listings.ts`, `tests/unit/services/listings.test.ts`. Deps: T-M3-11, T-M3-01. Done: `U tests/unit/services/listings.test.ts`. AC: AC-M3-01, AC-M3-02, AC-M3-03.
- [x] **T-M3-13 Deals + reviews services** — Files: `src/server/services/{deals,reviews}.service.ts`, `tests/unit/services/{deals,reviews}.test.ts`. Do: self-contact rejected. Deps: T-M3-11, T-M3-02. Done: `U tests/unit/services/deals.test.ts tests/unit/services/reviews.test.ts`. AC: AC-M3-04, AC-M3-05, AC-M3-06.
- [x] **T-M3-14 Trust service** — Files: `src/server/services/trust.service.ts`, `tests/unit/services/trust.test.ts`. Deps: T-M3-09. Done: `U tests/unit/services/trust.test.ts`. AC: AC-M3-07.
- [x] **T-M3-15 Scam service** — Files: `src/server/services/scam.service.ts`, `src/server/db/queries/scam.ts`, `tests/unit/services/scam.test.ts`. Do: submit (verified, consent, 5/day, phone HMAC), public check by username, phone, `/u/<handle>` URL; neutral message; response or appeal. Deps: T-M3-10, T-M3-11, T-M3-04. Done: `U tests/unit/services/scam.test.ts` (plain phone never in output or logs). AC: AC-M3-09, AC-M3-10, AC-M3-11, AC-M3-12, AC-M3-13.
- [x] **T-M3-16 Admin scam service** — Files: `src/server/services/admin-scam.service.ts`, `tests/unit/services/admin-scam.test.ts`. Do: decide report and response with reason, audit, notify accused. Deps: T-M3-15. Done: `U tests/unit/services/admin-scam.test.ts`. AC: AC-M3-13, AC-M3-14.
- [x] **T-M3-17 Market + scam actions** — Files: `src/server/actions/{market,market-deals,scam}.actions.ts`. Deps: T-M3-13, T-M3-15, T-M3-16. Done: `npm run typecheck`. AC: AC-M3-01, AC-M3-04, AC-M3-09, AC-M3-13.
- [x] **T-M3-18 Routes** — Files: `src/app/api/{listings,scam-check}/route.ts`, `tests/unit/api/scam-check.test.ts`. Do: scam-check 30/min per IP-hash, anon allowed; listing filters combine with AND. Deps: T-M3-12, T-M3-15. Done: `U tests/unit/api/scam-check.test.ts`. AC: AC-M3-03, AC-M3-12, AC-M3-17.
- [x] **T-M3-19 Listing form + new page** — Files: `src/components/features/market/{ListingForm,PhotoPicker,PriceInput}.tsx`, `src/app/(main)/market/new/page.tsx`. Deps: T-M3-17, T-M2-43. Done: `npm run typecheck`. AC: AC-M3-02.
- [x] **T-M3-20 Market pages** — Files: `src/app/(main)/market/{page.tsx,[id]/page.tsx,mine/page.tsx}`, `src/components/features/market/{ListingCard,ListingFilters,ContactSeller}.tsx`. Deps: T-M3-18. Done: `npm run typecheck`. AC: AC-M3-03, AC-M3-04.
- [x] **T-M3-21 Deal page + review form** — Files: `src/app/(main)/deals/[id]/page.tsx`, `src/components/features/market/{DealPanel,ReviewForm}.tsx`. Deps: T-M3-17. Done: `npm run typecheck`. AC: AC-M3-05, AC-M3-06.
- [x] **T-M3-22 Trust panel** — Files: `src/components/features/profile/{TrustPanel,TrustDrawer}.tsx`, `src/components/features/profile/ProfileHeader.tsx` (edit). Deps: T-M3-14. Done: `npm run typecheck`. AC: AC-M3-07.
- [x] **T-M3-23 Scam-check page** — Files: `src/app/(public)/scam-check/page.tsx`, `src/components/features/scam/{ScamSearch,ScamResults,Disclaimer}.tsx`. Deps: T-M3-18. Done: `npm run typecheck`. AC: AC-M3-11, AC-M3-12.
- [x] **T-M3-24 Report form + respond page** — Files: `src/app/(main)/scam-report/new/page.tsx`, `src/app/(main)/scam-check/[reportId]/respond/page.tsx`, `src/components/features/scam/{ScamReportForm,RespondForm}.tsx`. Deps: T-M3-17. Done: `npm run typecheck`. AC: AC-M3-09, AC-M3-13.
- [x] **T-M3-25 Admin scam + listing categories** — Files: `src/app/admin/scam/page.tsx`, `src/components/features/admin/ScamQueue.tsx`, `src/app/admin/categories/page.tsx` (edit: listing kind). Deps: T-M3-16, T-M2-67. Done: `npm run typecheck`. AC: AC-M3-14, AC-M3-15.
- [x] **T-M3-26 E2E market** — Files: `tests/e2e/market.spec.ts`. Do: unverified locked state, create listing, filters, contact, deal both confirm, one review each. Deps: T-M3-21, T-M3-20. Done: `E tests/e2e/market.spec.ts`. AC: AC-M3-01..06.
- [x] **T-M3-27 E2E scam** — Files: `tests/e2e/scam.spec.ts`. Do: report, staff uphold, public check by username/phone/URL, response and accept, plain phone never in DOM or API. Deps: T-M3-24, T-M3-25, T-M3-23. Done: `E tests/e2e/scam.spec.ts`. AC: AC-M3-09..14.
- [x] **T-M3-28 M3 gate + commit** — Do: `GATE && R tests/rls && E tests/e2e`. Commit: `feat(m3): marketplace, trust score, scam check`. AC: all AC-M3.

---

## M4 News and context notes (branch `feat/m4-news`)

**Batches:** M4-A T-M4-01..04 (DB) / M4-B T-M4-05..07 (RLS tests) / M4-C T-M4-08..11 (libs, services; PAR with A, B for T-M4-08..09) / M4-D T-M4-12..15 / M4-E T-M4-16..20 / M4-F T-M4-21..23.

- [x] **T-M4-01 Outlets + articles** — Files: `supabase/migrations/<ts>_m4_{outlets,outlet_members,articles,article_sources,article_corrections}.sql`. Deps: M2. Done: `supabase db reset`. AC: AC-M4-01, AC-M4-02, AC-M4-03.
- [x] **T-M4-02 Edit/decide functions + follows** — Files: `supabase/migrations/<ts>_m4_{fn_edit_article,fn_decide_outlet,outlet_follows}.sql` (correction required, publish needs 1+ sources, cert path nulled, audit). Deps: T-M4-01. Done: `supabase db reset`. AC: AC-M4-02, AC-M4-04.
- [x] **T-M4-03 Notes + bridge status** — Files: `supabase/migrations/<ts>_m4_{context_notes,note_ratings,note_rater_clusters,fn_note_bridge}.sql`. Deps: T-M4-01. Done: `supabase db reset`. AC: AC-M4-06, AC-M4-07.
- [x] **T-M4-04 Cert storage + anonymize v4** — Files: `supabase/migrations/<ts>_m4_{storage_outlet_docs,fn_anonymize_v4}.sql`. Deps: T-M4-01. Done: `supabase db reset && npm run db:types`. AC: AC-M4-01, AC-M4-10.
- [x] **T-M4-05 Outlet RLS tests** — Files: `tests/rls/{outlets,outlet-members,storage-outlet-docs}.rls.test.ts`. Deps: T-M4-02. Done: `R tests/rls/outlets.rls.test.ts tests/rls/outlet-members.rls.test.ts tests/rls/storage-outlet-docs.rls.test.ts`. AC: AC-M4-01, AC-M4-02.
- [x] **T-M4-06 Article RLS tests** — Files: `tests/rls/{articles,article-sources,article-corrections,outlet-follows}.rls.test.ts`. Do: javascript:/data: URLs rejected, corrections immutable, original date unchanged. Deps: T-M4-02. Done: `R tests/rls/articles.rls.test.ts tests/rls/article-sources.rls.test.ts tests/rls/article-corrections.rls.test.ts tests/rls/outlet-follows.rls.test.ts`. AC: AC-M4-03, AC-M4-04.
- [x] **T-M4-07 Note RLS + bridge fixtures** — Files: `tests/rls/{context-notes,note-ratings,note-bridge}.rls.test.ts`. Do: one-sided helpful ratings do not show; both clusters at 3+ and 60% do. Deps: T-M4-03. Done: `R tests/rls/context-notes.rls.test.ts tests/rls/note-ratings.rls.test.ts tests/rls/note-bridge.rls.test.ts`. AC: AC-M4-06, AC-M4-07.
- [x] **T-M4-08 Bridging lib** — Files: `src/lib/bridging.ts` (deterministic 2-means, 20 iterations, raters under 5 unclustered), `tests/unit/lib/bridging.test.ts` (two-camp fixture, same input same output). Deps: M0. Done: `U tests/unit/lib/bridging.test.ts`. AC: AC-M4-08.
- [x] **T-M4-09 News validators + i18n** — Files: `src/server/validators/news.schema.ts`, `src/lib/i18n/mn/news.ts`, `tests/unit/validators/news.schema.test.ts`. Deps: T-M2-17. Done: `U tests/unit/validators/news.schema.test.ts`. AC: AC-M4-03.
- [x] **T-M4-10 Outlets + articles services** — Files: `src/server/services/{outlets,articles}.service.ts`, `src/server/db/queries/news.ts`, `tests/unit/services/{outlets,articles}.test.ts`. Do: followed-only default scope ordered by `published_at`. Deps: T-M4-09, T-M4-02. Done: `U tests/unit/services/outlets.test.ts tests/unit/services/articles.test.ts`. AC: AC-M4-01..05.
- [x] **T-M4-11 Notes service** — Files: `src/server/services/notes.service.ts`, `tests/unit/services/notes.test.ts`. Deps: T-M4-09, T-M4-03. Done: `U tests/unit/services/notes.test.ts`. AC: AC-M4-06, AC-M4-07.
- [x] **T-M4-12 Note cluster cron** — Files: `src/server/services/cron-note-clusters.service.ts`, `src/app/api/cron/note-clusters/route.ts`, `vercel.json` (edit), `tests/unit/api/cron-note-clusters.test.ts`. Deps: T-M4-08, T-M1-20. Done: `U tests/unit/api/cron-note-clusters.test.ts` (401 without bearer). AC: AC-M4-09.
- [x] **T-M4-13 Admin outlets service** — Files: `src/server/services/admin-outlets.service.ts`, `tests/unit/services/admin-outlets.test.ts`. Deps: T-M4-10. Done: `U tests/unit/services/admin-outlets.test.ts`. AC: AC-M4-02, AC-M4-11.
- [x] **T-M4-14 News actions** — Files: `src/server/actions/{news,news-outlets,news-notes}.actions.ts`. Deps: T-M4-10, T-M4-11, T-M4-13. Done: `npm run typecheck`. AC: AC-M4-01..04, AC-M4-06.
- [x] **T-M4-15 News route + no-engagement test** — Files: `src/app/api/news/route.ts`, `tests/unit/api/news-order.test.ts`. Deps: T-M4-10. Done: `U tests/unit/api/news-order.test.ts` (varying note counts do not change order). AC: AC-M4-05.
- [x] **T-M4-16 News list pages** — Files: `src/app/(main)/news/{page.tsx,outlets/page.tsx,o/[slug]/page.tsx}`, `src/components/features/news/{ArticleCard,OutletCard}.tsx`. Deps: T-M4-15. Done: `npm run typecheck`. AC: AC-M4-05.
- [x] **T-M4-17 Article page** — Files: `src/app/(main)/news/a/[id]/page.tsx`, `src/components/features/news/{SourcesList,CorrectionsHistory}.tsx`. Deps: T-M4-16. Done: `npm run typecheck`. AC: AC-M4-03, AC-M4-04.
- [x] **T-M4-18 Apply, write, edit pages** — Files: `src/app/(main)/news/{apply,write}/page.tsx`, `src/app/(main)/news/a/[id]/edit/page.tsx`, `src/components/features/news/{OutletApplyForm,ArticleForm}.tsx`. Deps: T-M4-14. Done: `npm run typecheck`. AC: AC-M4-01, AC-M4-03, AC-M4-04.
- [x] **T-M4-19 Context notes UI** — Files: `src/components/features/news/{NotesSection,NoteForm,NoteRating}.tsx`. Deps: T-M4-17, T-M4-14. Done: `npm run typecheck`. AC: AC-M4-06, AC-M4-07.
- [x] **T-M4-20 Admin outlets page** — Files: `src/app/admin/outlets/page.tsx`, `src/components/features/admin/OutletQueue.tsx`. Deps: T-M4-13. Done: `npm run typecheck`. AC: AC-M4-11.
- [x] **T-M4-21 Reports on articles and notes** — Files: `src/components/features/news/ArticleMenu.tsx`, `src/components/features/news/NoteMenu.tsx`, `tests/rls/reports-news.rls.test.ts`. Deps: T-M4-17, T-M2-53. Done: `R tests/rls/reports-news.rls.test.ts`. AC: AC-M4-10.
- [x] **T-M4-22 E2E news** — Files: `tests/e2e/news.spec.ts`. Do: apply, approve, publish, correction history, followed scope, note shown only after both clusters rate. Deps: T-M4-19, T-M4-20, T-M4-18. Done: `E tests/e2e/news.spec.ts`. AC: AC-M4-01..07.
  - Notes (M4 execution): migrations applied with `supabase migration up --local` instead of `supabase db reset` (keeps the local admin account). Extra small units: `m4_fn_apply_outlet`, `m4_fn_publish_article`, `m4_fn_anonymize_news`, `m4_fn_moderate_news` (moderate_content v3: article, note), `src/lib/{slug,safe-url}.ts`, `src/types/news.ts`, `articles-query.service.ts`, `/api/admin/outlets/[id]/cert`, news i18n split into `news`, `news-forms`, `news-notes`, `admin-outlets`. Articles and sources are written only through `publish_article()` (no direct insert grant) so a published article always has 1+ sources. Verified users (raters) also read notes that still need ratings, labelled "needs more ratings"; readers see only `shown` notes. Certificate upload is images only (JPEG/PNG/WebP; the bucket also allows PDF); path `<outlet_id>/<uuid>.<ext>`. Note rate limits: `note` 10/day, `note_rate` 60/hour, `outlet_apply` 3/day. Cron `/api/cron/note-clusters` daily 20:00 UTC in `vercel.json`.
- [x] **T-M4-23 M4 gate + commit** — Commit: `feat(m4): verified news and context notes`. AC: all AC-M4.

---

## M5 Teen space, behind flag `teen_space` (branch `feat/m5-teen`)

- TODO(TEEN_SIGNUP_CAP): `TEEN_SIGNUP_CAP` (env, default 50) is parsed in `src/config/env.ts` since M0 but not enforced yet; wire it in T-M5-05 (`trg_signup_teen`, atomic cap) and T-M5-23 (register cap message). Deferred from M1 by orchestrator decision.

**Batches:** M5-A T-M5-01..06 (DB) / M5-B T-M5-07..10 (RLS) / M5-C T-M5-11..14 (RLS) / M5-D T-M5-15..18 (PAR with A to C) / M5-E T-M5-19..22 / M5-F T-M5-23..26 / M5-G T-M5-27..31 / M5-H T-M5-32..35 / M5-I T-M5-36..40.

- [ ] **T-M5-01 Teen profile tables** — Files: `supabase/migrations/<ts>_m5_{teen_profiles,teen_settings,teen_signup_state,fn_teen_enabled}.sql` (`teen_enabled()` reads flag; every teen policy calls it). Deps: M2. Done: `supabase db reset`. AC: AC-M5-01, AC-M5-08, AC-M5-16.
- [ ] **T-M5-02 Parent links + functions** — Files: `supabase/migrations/<ts>_m5_{parent_links,fn_is_parent_of,fn_parent_link}.sql` (hashed email and token, 7-day expiry, parent verified and 18+, max 5 teens, max 2 parents, `guardian` consent, attestation). Deps: T-M5-01. Done: `supabase db reset`. AC: AC-M5-05, AC-M5-06, AC-M5-07.
- [ ] **T-M5-03 Friends, blocks, groups** — Files: `supabase/migrations/<ts>_m5_{teen_friendships,teen_blocks,teen_groups,teen_group_members}.sql`. Deps: T-M5-02. Done: `supabase db reset`. AC: AC-M5-09.
- [ ] **T-M5-04 Teen posts** — Files: `supabase/migrations/<ts>_m5_{teen_posts,teen_post_images,teen_comments}.sql` (image posts start pending; no write before approved link). Deps: T-M5-03. Done: `supabase db reset`. AC: AC-M5-04, AC-M5-12.
- [ ] **T-M5-05 Teen DM, storage, signup cap** — Files: `supabase/migrations/<ts>_m5_{policies_teen_dm,storage_teen_media,trg_signup_teen}.sql` (accepted friends and `dm_allowed`; no parent select on messages; atomic cap). Deps: T-M5-04. Done: `supabase db reset`. AC: AC-M5-10, AC-M5-11, AC-M5-16, AC-M5-20.
- [ ] **T-M5-06 promote_teens + cron + anonymize v5** — Files: `supabase/migrations/<ts>_m5_{fn_promote_teens,fn_touch_login_v2,cron_promote,fn_anonymize_v5}.sql`. Deps: T-M5-05. Done: `supabase db reset && npm run db:types`. AC: AC-M5-17, AC-M5-18, AC-M5-22.
- [ ] **T-M5-07 Teen profile + flag RLS tests** — Files: `tests/rls/{teen-profiles,teen-settings,teen-flag-off}.rls.test.ts`. Do: flag off rejects all teen writes; column test for other teens. Deps: T-M5-01. Done: `R tests/rls/teen-profiles.rls.test.ts tests/rls/teen-settings.rls.test.ts tests/rls/teen-flag-off.rls.test.ts`. AC: AC-M5-01, AC-M5-08.
- [ ] **T-M5-08 Parent link RLS tests** — Files: `tests/rls/{parent-links,parent-link-fns}.rls.test.ts`. Do: unverified, under-18, wrong email, reuse, expired, 6th teen, 3rd parent. Deps: T-M5-02. Done: `R tests/rls/parent-links.rls.test.ts tests/rls/parent-link-fns.rls.test.ts`. AC: AC-M5-05, AC-M5-06, AC-M5-07.
- [ ] **T-M5-09 Friends/groups RLS tests** — Files: `tests/rls/{teen-friendships,teen-blocks,teen-groups}.rls.test.ts`. Deps: T-M5-03. Done: `R tests/rls/teen-friendships.rls.test.ts tests/rls/teen-blocks.rls.test.ts tests/rls/teen-groups.rls.test.ts`. AC: AC-M5-09.
- [ ] **T-M5-10 Teen posts RLS tests** — Files: `tests/rls/{teen-posts,teen-comments}.rls.test.ts`. Do: pre-approval writes denied, image posts pending, staff approve. Deps: T-M5-04. Done: `R tests/rls/teen-posts.rls.test.ts tests/rls/teen-comments.rls.test.ts`. AC: AC-M5-04, AC-M5-12.
- [ ] **T-M5-11 Isolation matrix** — Files: `tests/rls/teen-isolation.rls.test.ts`, `tests/rls/teen-adult-contact.rls.test.ts`. Do: parameterized over every teen table; adult, unverified adult, verified unlinked adult, linked parent; teen sees zero rows on main tables; teen excluded from main search, feed, directory, news, stats, scam-check. Deps: T-M5-06. Done: `R tests/rls/teen-isolation.rls.test.ts tests/rls/teen-adult-contact.rls.test.ts`. AC: AC-M5-02, AC-M5-03, AC-M5-10, AC-M5-21.
- [ ] **T-M5-12 Teen DM RLS tests** — Files: `tests/rls/{teen-messages,teen-dm-parent}.rls.test.ts`. Deps: T-M5-05. Done: `R tests/rls/teen-messages.rls.test.ts tests/rls/teen-dm-parent.rls.test.ts`. AC: AC-M5-10, AC-M5-11.
- [ ] **T-M5-13 Teen storage + cap tests** — Files: `tests/rls/{storage-teen-media,teen-signup-cap}.rls.test.ts`. Do: cap past limit creates nothing (concurrent calls). Deps: T-M5-05. Done: `R tests/rls/storage-teen-media.rls.test.ts tests/rls/teen-signup-cap.rls.test.ts`. AC: AC-M5-16, AC-M5-20.
- [ ] **T-M5-14 Promotion tests** — Files: `tests/rls/{promote-teens,promote-regression}.rls.test.ts`. Do: day before no, day of yes, idempotent, login trigger, friends become mutual follows when both main, adult-contact matrix rerun after promotion. Deps: T-M5-06, T-M5-11. Done: `R tests/rls/promote-teens.rls.test.ts tests/rls/promote-regression.rls.test.ts`. AC: AC-M5-17, AC-M5-18, AC-M5-19, AC-M5-22.
- [ ] **T-M5-15 Mailer + parent token** — Files: `src/server/services/mailer.service.ts` (transport: Resend HTTP, or file outbox under `.outbox/` when `RESEND_API_KEY` is empty), `src/lib/parent-token.ts`, `tests/unit/{services/mailer,lib/parent-token}.test.ts`. Deps: T-M0-17. Done: `U tests/unit/services/mailer.test.ts tests/unit/lib/parent-token.test.ts`. AC: AC-M5-05.
- [ ] **T-M5-16 Parent links service** — Files: `src/server/services/parent-links.service.ts`, `src/server/db/queries/teen-links.ts`, `tests/unit/services/parent-links.test.ts`. Do: email not persisted, one-time token, guardian consent, attestation, revoke. Deps: T-M5-15, T-M5-02. Done: `U tests/unit/services/parent-links.test.ts`. AC: AC-M5-05, AC-M5-06, AC-M5-07.
- [ ] **T-M5-17 Teen validators + profile service** — Files: `src/server/validators/teen.schema.ts`, `src/server/services/teen-profile.service.ts`, `tests/unit/services/teen-profile.test.ts`. Deps: T-M5-01. Done: `U tests/unit/services/teen-profile.test.ts`. AC: AC-M5-08.
- [ ] **T-M5-18 Friends service** — Files: `src/server/services/teen-friends.service.ts`, `tests/unit/services/teen-friends.test.ts`. Do: exact handle code or shared group only. Deps: T-M5-17, T-M5-03. Done: `U tests/unit/services/teen-friends.test.ts`. AC: AC-M5-09, AC-M5-10.
- [ ] **T-M5-19 Groups + posts services** — Files: `src/server/services/{teen-groups,teen-posts}.service.ts`, `src/server/db/queries/teen-content.ts`, `tests/unit/services/teen-posts.test.ts`. Deps: T-M5-18, T-M5-04. Done: `U tests/unit/services/teen-posts.test.ts`. AC: AC-M5-12.
- [ ] **T-M5-20 Teen messages service** — Files: `src/server/services/teen-messages.service.ts`, `tests/unit/services/teen-messages.test.ts`. Deps: T-M5-18, T-M5-05. Done: `U tests/unit/services/teen-messages.test.ts`. AC: AC-M5-11.
- [ ] **T-M5-21 Settings + parent dashboard services** — Files: `src/server/services/{teen-settings,parent-dashboard}.service.ts`, `tests/unit/services/{teen-settings,parent-dashboard}.test.ts`. Do: teen may only tighten; no message access. Deps: T-M5-16. Done: `U tests/unit/services/teen-settings.test.ts tests/unit/services/parent-dashboard.test.ts`. AC: AC-M5-14, AC-M5-15.
- [ ] **T-M5-22 Admin teen service** — Files: `src/server/services/admin-teen.service.ts`, `tests/unit/services/admin-teen.test.ts`. Do: queue by priority then age, 12 h SLA, decide with reason and audit, 10% (min 1 per day) link spot-check list. Deps: T-M5-19, T-M5-16. Done: `U tests/unit/services/admin-teen.test.ts`. AC: AC-M5-07, AC-M5-12, AC-M5-13.
- [ ] **T-M5-23 Register teen path + cap** — Files: `src/server/services/auth-register.service.ts` (edit), `tests/unit/services/auth-register-teen.test.ts`. Do: flag on registers `space='teen'`, cap waiting message. Deps: T-M5-05. Done: `U tests/unit/services/auth-register-teen.test.ts tests/unit/services/auth-register.test.ts`. AC: AC-M5-02, AC-M5-16, AC-M1-04.
- [ ] **T-M5-24 Teen feed route + exclusions** — Files: `src/app/api/teen/feed/route.ts`, `src/app/api/messages/route.ts` (edit: parent on teen conversation returns FORBIDDEN), `tests/unit/api/teen-feed.test.ts`. Deps: T-M5-19, T-M5-21. Done: `U tests/unit/api/teen-feed.test.ts`. AC: AC-M5-15, AC-M5-21.
- [ ] **T-M5-25 Teen actions** — Files: `src/server/actions/{teen,teen-social,teen-content}.actions.ts`. Deps: T-M5-16..21. Done: `npm run typecheck`. AC: AC-M5-04, AC-M5-14.
- [ ] **T-M5-26 Space gate middleware** — Files: `src/lib/middleware/space-gate.ts`, `src/proxy.ts` (edit), `tests/unit/middleware/space-gate.test.ts`. Do: teen redirected to `/teen`; flag off shows coming-soon for `/teen` and `/parent`. Deps: T-M5-01. Done: `U tests/unit/middleware/space-gate.test.ts`. AC: AC-M5-01, AC-M5-02.
- [ ] **T-M5-27 Teen shell + home** — Files: `src/components/layout/TeenShell.tsx`, `src/app/teen/{layout,page}.tsx`, `src/lib/i18n/mn/teen.ts`, `src/app/teen/coming-soon/page.tsx`. Deps: T-M5-25. Done: `npm run typecheck`. AC: AC-M5-04, AC-M5-01.
- [ ] **T-M5-28 Link parent UI** — Files: `src/app/teen/link-parent/page.tsx`, `src/components/features/teen/{InviteParentForm,LinkStatus}.tsx`. Deps: T-M5-27. Done: `npm run typecheck`. AC: AC-M5-05.
- [ ] **T-M5-29 Parent pages** — Files: `src/app/parent/{page.tsx,accept/page.tsx}`, `src/components/features/teen/{ParentAcceptForm,ParentDashboard,PrivacyToggles}.tsx`. Deps: T-M5-27. Done: `npm run typecheck`. AC: AC-M5-06, AC-M5-07, AC-M5-14, AC-M5-15.
- [ ] **T-M5-30 Friends UI** — Files: `src/app/teen/friends/page.tsx`, `src/components/features/teen/{FriendList,FriendRequestForm}.tsx`. Deps: T-M5-27. Done: `npm run typecheck`. AC: AC-M5-09.
- [ ] **T-M5-31 Groups UI** — Files: `src/app/teen/groups/{page.tsx,new/page.tsx,[id]/page.tsx}`, `src/components/features/teen/{GroupCard,GroupForm}.tsx`. Deps: T-M5-27. Done: `npm run typecheck`. AC: AC-M5-12.
- [ ] **T-M5-32 Teen profile + posts UI** — Files: `src/app/teen/profile/page.tsx`, `src/components/features/teen/{TeenProfileForm,TeenComposer,TeenPostCard}.tsx`. Do: image posts show "pending review". Deps: T-M5-27. Done: `npm run typecheck`. AC: AC-M5-08, AC-M5-12.
- [ ] **T-M5-33 Teen messages UI** — Files: `src/app/teen/messages/page.tsx`, `src/components/features/teen/TeenChat.tsx`. Deps: T-M5-27, T-M2-50. Done: `npm run typecheck`. AC: AC-M5-11.
- [ ] **T-M5-34 Admin teen page** — Files: `src/app/admin/teen/page.tsx`, `src/components/features/admin/{TeenQueue,LinkSpotCheck}.tsx`. Deps: T-M5-22. Done: `npm run typecheck`. AC: AC-M5-07, AC-M5-12, AC-M5-13.
- [ ] **T-M5-35 Teen reports** — Files: `src/components/features/teen/TeenReportButton.tsx`, `tests/rls/teen-reports.rls.test.ts`. Do: reports from teens and `minor_safety` are urgent. Deps: T-M5-27, T-M2-08. Done: `R tests/rls/teen-reports.rls.test.ts`. AC: AC-M5-13.
- [ ] **T-M5-36 E2E teen onboarding** — Files: `tests/e2e/teen-onboarding.spec.ts`. Do: flag on, teen registers, parent verified and linked via outbox email, approval, pre-approval locks. Deps: T-M5-28, T-M5-29. Done: `E tests/e2e/teen-onboarding.spec.ts`. AC: AC-M5-04..07.
- [ ] **T-M5-37 E2E teen social** — Files: `tests/e2e/teen-social.spec.ts`. Deps: T-M5-30..33. Done: `E tests/e2e/teen-social.spec.ts`. AC: AC-M5-09, AC-M5-11, AC-M5-12.
- [ ] **T-M5-38 E2E parent + isolation + flag** — Files: `tests/e2e/teen-parent.spec.ts`. Do: `/feed` redirects teen to `/teen`; flag off pages; parent has no DM route. Deps: T-M5-34. Done: `E tests/e2e/teen-parent.spec.ts`. AC: AC-M5-01, AC-M5-02, AC-M5-03, AC-M5-14, AC-M5-15.
- [ ] **T-M5-39 E2E promotion + deletion** — Files: `tests/e2e/teen-promotion.spec.ts`. Do: login-time promotion banner, no teen content afterwards, teen account delete tombstones DMs. Deps: T-M5-37. Done: `E tests/e2e/teen-promotion.spec.ts`. AC: AC-M5-17, AC-M5-18, AC-M5-19, AC-M5-22.
- [ ] **T-M5-40 M5 gate + commit** — Do: `GATE && R tests/rls && E tests/e2e`. Commit: `feat(m5): teen space behind flag, parent link, moderation`. Flag stays off by default. AC: all AC-M5.

---

## M6 Invites, hardening, demo seed, docs (branches `feat/m6-*`)

**Batches:** M6-A T-M6-01..05 (invites + metrics) / M6-B T-M6-06..08 / M6-C T-M6-09..12 / M6-D T-M6-13..16 / M6-E T-M6-17..19 (seed libs, PAR with A to D) / M6-F T-M6-20..23 / M6-G T-M6-24..26 / M6-H T-M6-27..30 / M6-I T-M6-31..32 (after BLOCKER-B).
Branches: `feat/m6-invites` (A), `feat/m6-hardening` (B to D), `feat/m6-seed` (E to G), `feat/m6-docs` (H, I).

- TODO(ANON_STORAGE_OUTLET_DOCS): the anonymize storage scrub must also delete pending outlet certificates (bucket of `m4_storage_outlet_docs`, images only, no change to the upload rule). The M1 storage TODO covers all buckets; check this bucket is in its list when it ships.

- [ ] **T-M6-01 Invites DB** — Files: `supabase/migrations/<ts>_m6_{invite_links,fn_create_invite,view_invite_stats}.sql` (max 5, verified, not demo; joined count excludes demo). Deps: M2. Done: `supabase db reset`. AC: AC-M6-01, AC-M6-02.
- [ ] **T-M6-02 Metrics rollup + retention SQL** — Files: `supabase/migrations/<ts>_m6_{metrics_daily,fn_refresh_metrics,cron_jobs,fn_purge_metadata}.sql` (hourly refresh, demo excluded, same logic as `admin_metrics()`). Deps: T-M2-63. Done: `supabase db reset && npm run db:types`. AC: AC-M6-17, AC-M6-22.
- [ ] **T-M6-03 Invites + metrics RLS tests** — Files: `tests/rls/{invite-links,metrics-daily}.rls.test.ts`. Do: 6th invite rejected, unverified rejected, demo rows excluded, D1 and D7 fixtures. Deps: T-M6-02. Done: `R tests/rls/invite-links.rls.test.ts tests/rls/metrics-daily.rls.test.ts`. AC: AC-M6-01, AC-M6-17, AC-M6-22.
- [ ] **T-M6-04 Invites service + actions** — Files: `src/server/validators/invites.schema.ts`, `src/server/services/invites.service.ts`, `src/server/actions/invites.actions.ts`, `tests/unit/services/invites.test.ts`. Deps: T-M6-01. Done: `U tests/unit/services/invites.test.ts`. AC: AC-M6-01, AC-M6-02.
- [ ] **T-M6-05 Invites page + stats grouping** — Files: `src/app/(main)/invites/page.tsx`, `src/components/features/invites/{InviteList,CopyButton}.tsx`, `supabase/migrations/<ts>_m6_views_stats_invites.sql` (group invite sources under one "invites" label). Deps: T-M6-04. Done: `R tests/rls/stats-public.rls.test.ts` (extended) and `npm run typecheck`. Commit on `feat/m6-invites`: `feat(m6): invites and invite stats`. AC: AC-M6-02, AC-M6-03.
- [ ] **T-M6-06 Retention cron** — Files: `src/server/services/cron-purge-metadata.service.ts`, `src/app/api/cron/purge-metadata/route.ts`, `vercel.json` (edit), `tests/unit/api/cron-purge-metadata.test.ts`. Deps: T-M6-02. Done: `U tests/unit/api/cron-purge-metadata.test.ts`. AC: support (overview 6.2).
- [ ] **T-M6-07 Error and offline pages** — Files: `src/app/{not-found,error}.tsx`, `src/app/offline/page.tsx`, `public/sw.js`, `src/lib/i18n/mn/system.ts`. Deps: M2. Done: `npm run typecheck`. AC: AC-M6-04.
- [ ] **T-M6-08 State audit + e2e** — Files: `tests/unit/guards/list-states.test.ts` (every list page has `loading.tsx` and empty/error components), `tests/e2e/system-states.spec.ts` (404, 500 without stack, `context.setOffline`). Deps: T-M6-07. Done: `U tests/unit/guards/list-states.test.ts && E tests/e2e/system-states.spec.ts`. AC: AC-M6-04.
- [ ] **T-M6-09 Rate-limit table test** — Files: `tests/unit/actions/rate-limit-table.test.ts` (register, login, report, message, post, comment, scam report, verification, export, scam-check against overview 6.3). Deps: M3. Done: `U tests/unit/actions/rate-limit-table.test.ts`. AC: AC-M6-05.
- [ ] **T-M6-10 Upload checks per path** — Files: `tests/unit/uploads/{avatar-post-dm-product,listing-evidence-id,teen-certificate}.test.ts`. Deps: M5. Done: `U tests/unit/uploads`. AC: AC-M6-07.
- [ ] **T-M6-11 Security headers + CSP** — Files: `next.config.ts` (edit: headers), `src/lib/middleware/csp.ts`, `src/proxy.ts` (edit: nonce), `tests/e2e/headers.spec.ts`. Deps: T-M6-07. Done: `E tests/e2e/headers.spec.ts`. AC: AC-M6-10.
- [ ] **T-M6-12 CSRF tests** — Files: `tests/e2e/csrf.spec.ts`, `tests/unit/lib/origin.test.ts`. Do: cross-origin POST to action endpoint and mutating routes rejected. Deps: T-M6-11. Done: `U tests/unit/lib/origin.test.ts && E tests/e2e/csrf.spec.ts`. AC: AC-M6-09.
- [ ] **T-M6-13 XSS stored payloads** — Files: `tests/e2e/xss-stored.spec.ts`. Do: payload in post, comment, bio, display name, listing, article, note, message, group name. Deps: M5. Done: `E tests/e2e/xss-stored.spec.ts`. AC: AC-M6-08.
- [ ] **T-M6-14 Analytics** — Files: `src/components/layout/AnalyticsGate.tsx`, `src/app/layout.tsx` (edit), `src/lib/i18n/mn/consents.ts` (edit: list Vercel Analytics), `tests/e2e/analytics.spec.ts`. Deps: T-M6-11. Done: `E tests/e2e/analytics.spec.ts` (no analytics script on `/admin`). AC: AC-M6-12.
- [ ] **T-M6-15 List endpoint contract test** — Files: `tests/unit/api/all-lists-cursor.test.ts` (feed, search, directory, market, news, teen feed, notifications, messages, admin queues). Deps: M5. Done: `U tests/unit/api/all-lists-cursor.test.ts`. AC: AC-M6-13.
- [ ] **T-M6-16 E2E all lists** — Files: `tests/e2e/lists-scroll.spec.ts`. Do: skeleton, pull-to-refresh on touch, caught up for each list screen. Deps: T-M6-15. Done: `E tests/e2e/lists-scroll.spec.ts`. Commit on `feat/m6-hardening`: `feat(m6): error pages, headers, csrf, xss and list tests`. AC: AC-M6-14.
- [ ] **T-M6-17 Seed library** — Files: `supabase/seed/lib/{guard,text-mn,images,client}.ts`, `tests/unit/seed/guard.test.ts`. Do: refuse when `NODE_ENV=production` without `--force` and confirm var; Mongolian text bank; generated pattern images only; `@demo.invalid` emails with random passwords. Deps: M5. Done: `U tests/unit/seed/guard.test.ts`. AC: AC-M6-18, AC-M6-19, AC-M6-21.
- [ ] **T-M6-18 Seed users + businesses** — Files: `supabase/seed/steps/{users,businesses}.ts`. Do: 30 users, 10 businesses, all `is_demo=true`. Deps: T-M6-17. Done: `npm run typecheck`. AC: AC-M6-15.
- [ ] **T-M6-19 Seed social** — Files: `supabase/seed/steps/{posts,comments-likes}.ts`. Do: 150 posts with comments and likes, seeded activity days. Deps: T-M6-18. Done: `npm run typecheck`. AC: AC-M6-15.
- [ ] **T-M6-20 Seed market + scam** — Files: `supabase/seed/steps/{listings,scam}.ts`. Do: 40 listings with reviews, a few scam reports including upheld. Deps: T-M6-19. Done: `npm run typecheck`. AC: AC-M6-15.
- [ ] **T-M6-21 Seed news + notes** — Files: `supabase/seed/steps/{outlets,articles,notes}.ts`. Do: 5 invented outlets, 30 articles, one with correction history, raters in both clusters so at least one note shows. Deps: T-M6-20. Done: `npm run typecheck`. AC: AC-M6-15.
- [ ] **T-M6-22 Seed teen** — Files: `supabase/seed/steps/teen.ts`. Do: 8 teens, linked parent, 40 teen posts. Deps: T-M6-21. Done: `npm run typecheck`. AC: AC-M6-15.
- [ ] **T-M6-23 Seed orchestrator + count check** — Files: `supabase/seed/demo.ts`, `package.json` (`seed:demo`), `tests/rls/seed-demo.rls.test.ts`. Do: refuse to double-seed; SQL count check. Deps: T-M6-22. Done: `npm run seed:demo && R tests/rls/seed-demo.rls.test.ts`. AC: AC-M6-15, AC-M6-21, AC-M6-22.
- [ ] **T-M6-24 Demo clear** — Files: `supabase/seed/demo-clear.ts`, `package.json` (`seed:demo:clear`), `tests/rls/seed-clear.rls.test.ts`. Do: deletes `is_demo` rows and seed storage objects, second run reports 0, real rows untouched. Deps: T-M6-23. Done: `R tests/rls/seed-clear.rls.test.ts`. AC: AC-M6-20.
- [ ] **T-M6-25 Demo badge** — Files: `src/components/ui/DemoBadge.tsx`, edits to `src/components/features/{feed/PostCard,market/ListingCard,news/ArticleCard,teen/TeenPostCard,scam/ScamResults,profile/ProfileHeader}.tsx`, `tests/e2e/demo-label.spec.ts`. Deps: T-M6-23. Done: `E tests/e2e/demo-label.spec.ts`. AC: AC-M6-16.
- [ ] **T-M6-26 Demo exclusion tests** — Files: `tests/rls/demo-exclusion.rls.test.ts`. Do: insert demo and real rows, compare `/stats`, dashboard, `metrics_daily`, invite counts, waitlist counts. Deps: T-M6-23. Done: `R tests/rls/demo-exclusion.rls.test.ts`. AC: AC-M6-17, AC-M6-22. Commit on `feat/m6-seed`: `feat(m6): demo seed, clear script, demo labels`.
- [ ] **T-M6-27 RLS coverage + security review** — Files: `scripts/rls-coverage.mjs`, `tests/unit/scripts/rls-coverage.test.ts`, `docs/security-review.md`. Do: fail when a table has no test file; checklist with test links. Deps: M5. Done: `U tests/unit/scripts/rls-coverage.test.ts && node scripts/rls-coverage.mjs`. AC: AC-M6-06, AC-X-01.
- [ ] **T-M6-28 Final cross-cutting checks** — Files: `tests/e2e/a11y-all.spec.ts` (axe at 360 and 1280 px), `tests/e2e/no-pii-logs.spec.ts`, `tests/unit/guards/no-engagement-ranking.test.ts`, `scripts/scan-secrets.mjs` (edit if needed). Deps: T-M6-27, T-M6-16. Done: `E tests/e2e/a11y-all.spec.ts tests/e2e/no-pii-logs.spec.ts && U tests/unit/guards/no-engagement-ranking.test.ts`. AC: AC-X-03, AC-X-04, AC-X-05, AC-X-06.
- [ ] **T-M6-29 README** — Files: `README.md`. Do: setup, env, local Supabase, scripts, tests, folder map, team roles, manual checklist (360 px, screen reader, Mongolian copy). Deps: T-M6-24. Done: `U tests/unit/guards/brand.test.ts` plus manual run-through by a fresh teammate [manual]. AC: AC-M6-11.
- [ ] **T-M6-30 Deploy doc** — Files: `docs/deploy.md`. Do: Vercel, Supabase (region, extensions, cron, SMTP, buckets, flags), env vars, post-deploy checks, Pro upgrade note. Deps: T-M2-C3. Done: file exists and covers the six topics [manual]. AC: AC-M6-11.

### BLOCKER-B: needs user keys/accounts

STOP. Ask for production secrets and `RESEND_API_KEY`, and the domain decision (see `03-plan.md` section 0).

- [ ] **T-M6-31 Production config + deploy** — Do: set production env vars, push migrations (`supabase db push`), confirm `vercel.json` crons run with bearer, deploy, run `E tests/e2e --grep @smoke` against production URL, `npm run seed:demo` on a staging project only. Deps: BLOCKER-B, T-M6-30. Done: `/api/health` up and cron routes return 401 without secret. AC: AC-M1-39 (prod), AC-M6-12 (prod).
- [ ] **T-M6-32 Final gate + release** — Do: `GATE && R tests/rls && E tests/e2e`; `docs/claude/` reviewer handoff. Commit and tag: `chore(release): v0.1.0 demo build`. AC: all.

---

## Risks during execution

1. Edge runtime vs `server-only` services: middleware needs Supabase and `admin-session.service`. Next 16 renamed middleware to `src/proxy.ts` (export `proxy`), which always runs on the Node runtime; do not set `runtime` (the build fails). Services may be called from the proxy.
2. `force row level security` plus security-definer functions: functions must be owned by `postgres` (BYPASSRLS) so triggers can write system tables. Verify in T-M0-16 and T-M1-06.
3. Migration order: helper functions reference tables that appear later. Use plpgsql for function bodies that touch later tables, and keep the migration timestamp order = dependency order. Create migrations one at a time.
4. 100-line rule hits the usual suspects: `src/proxy.ts`, services with many methods, Zod schema files, SQL policy files. Split into `lib/middleware/*`, `<resource>-<part>.service.ts`, one migration per table. The hook blocks writes, so split before writing.
5. Realtime and Playwright flakiness (two browsers, 3 s budgets): use Playwright `expect.poll`, a fixed seed per test, and one worker for DM and notification specs.
6. Local mail: confirmation and reset links come from Inbucket; the executor must parse them from the Inbucket API, not the console.
7. Generated types go stale: run `npm run db:types` after each DB batch, otherwise typecheck fails in the next batch.
8. Docker or Supabase CLI missing on the machine: T-M0-10 fails fast. Report to the user instead of mocking RLS tests.
9. Cut line pressure: if time runs short, finish M2 and the M6 items T-M6-07, 09..14, 27..30 before touching M3-M5.
10. Clock-dependent tests (age boundary, 8 h admin session, 30-day anonymize, 15-minute edit window): inject the clock in libs and use SQL `set local` or fixed timestamps in RLS tests.
11. `docs/deploy.md` lives outside `docs/claude/` by the brief's requirement (OI-6); this is the only code-tree doc outside it, plus `README.md` and `docs/security-review.md`.
12. Accepted (orchestrator decision 5): `/api/growth/visit` can double-count a visit when the same visitor clears cookies or uses two browsers on one day; counts are indicative, not exact.

---

## Spec ambiguities resolved in this plan

1. Helper functions listed under M0 in the data doc depend on M1/M2/M5 tables. M0 ships `user_age`, `check_rate_limit`, `peek_rate_limit`, `is_feature_on`; `has_role`, `is_staff`, `my_space`, `is_active` ship in T-M1-03, `is_verified` in T-M1-47, `is_blocked_between` in T-M2-01, `is_parent_of` in T-M5-02.
2. Consent rows at register: the user has no session before email confirmation, so the signup trigger writes the three consent rows from signup metadata (T-M1-02) instead of a client insert.
3. `metrics_daily` is an M6 table in the data doc, but the dashboard is M2. M2 uses a live `admin_metrics()` function (T-M2-63); M6 adds the rollup with the same logic.
4. `stats_public` needs `verifications`, so the stats tasks run last in M1 (Part E) although they belong to growth.
5. Part order in M1 is auth, admin basics, growth, verification, stats, because the AdminShell and guard are needed by the sources and queue pages.
6. Ref cookie validation needs a database lookup in middleware; it uses an anon REST call to `sources_public`.
7. `anonymize_user` is created in M1 and extended by `create or replace` in M2, M3, M4 and M5 migrations as new tables arrive.
8. The parent-link email needs Resend, which needs a key. A file-outbox transport serves local, tests and CI; Resend is used only when `RESEND_API_KEY` is set.
9. `/api/health` and `vercel.json` crons are introduced when first needed (T-M1-57, T-M2-C3); `T-M0-14` adds no health route.

---

## Counts

| Milestone | Tasks | Batches | Branches |
|---|---|---|---|
| M0 | 23 | 5 (M0-A..E) | `feat/m0-foundation` |
| M1 | 67 | 17 (M1-A..Q) | `feat/m1-auth`, `feat/m1-admin-basics`, `feat/m1-growth`, `feat/m1-verification`, `feat/m1-stats` |
| M2 | 74 (70 local + 4 cloud) | 14 (M2-A..M, cloud) | `feat/m2-db`, `feat/m2-backend`, `feat/m2-ui`, `feat/m2-admin` |
| M3 | 28 | 8 | `feat/m3-market` |
| M4 | 23 | 6 | `feat/m4-news` |
| M5 | 40 | 9 | `feat/m5-teen` |
| M6 | 32 | 9 | `feat/m6-invites`, `feat/m6-hardening`, `feat/m6-seed`, `feat/m6-docs` |
| Total | 287 | 68 | |

---

## AC coverage table

Format: AC id: task ids. Every AC id of `02-spec-features.md` appears.

**M0:** AC-M0-01: T-M0-02, 03, 23. AC-M0-02: T-M0-04. AC-M0-03: T-M0-10, 16. AC-M0-04: T-M0-05, 09. AC-M0-05: T-M0-01, 05, 09. AC-M0-06: T-M0-06. AC-M0-07: T-M0-12, 16, 17. AC-M0-08: T-M0-15, T-M1-05. AC-M0-09: T-M0-03, 07, 09. AC-M0-10: T-M0-03, 09. AC-M0-11: T-M0-18, 19, 21. AC-M0-12: T-M0-22. AC-M0-13: T-M0-13, 16, 17.

**M1:**
AC-M1-01: T-M1-02, 06, 10, 18. AC-M1-02: T-M1-08, 15. AC-M1-03: T-M1-02, 06, 07, 10, 18. AC-M1-04: T-M1-02, 10, 18. AC-M1-05: T-M1-07, 14, 15.
AC-M1-06: T-M1-11, 13, 16, 17, 18. AC-M1-07: T-M1-11, 16, 19. AC-M1-08: T-M1-11, T-M0-09. AC-M1-09: T-M1-13, 19. AC-M1-10: T-M1-12, 19.
AC-M1-11: T-M1-12, 17, 19. AC-M1-12: T-M1-12, 23, 26. AC-M1-13: T-M1-01, 06, 36. AC-M1-14: T-M1-29, 30, 32, 36. AC-M1-15: T-M1-31, 36.
AC-M1-16: T-M1-28, 29. AC-M1-17: T-M1-34. AC-M1-18: T-M1-04, 06, 33. AC-M1-19: T-M1-22, 24, 26. AC-M1-20: T-M1-20, 21, 24, 25, 26.
AC-M1-21: T-M1-10, 19, 40, 41. AC-M1-22: T-M1-02, 06, 15. AC-M1-23: T-M1-40, 43. AC-M1-24: T-M1-42. AC-M1-25: T-M1-41.
AC-M1-26: T-M1-65, 66. AC-M1-27: T-M1-44, 45. AC-M1-28: T-M1-67. AC-M1-29: T-M1-58, T-M2-12, 24, 25. AC-M1-30: T-M1-48, 50, 54, 59.
AC-M1-31: T-M1-51, 53, 54. AC-M1-32: T-M1-46, 49, 54. AC-M1-33: T-M1-55, 56, 61, 62. AC-M1-34: T-M1-47, 50, 55, 63. AC-M1-35: T-M1-47, 50, 55, 62.
AC-M1-36: T-M1-47, 50, 55, 62. AC-M1-37: T-M1-47, 50, 55, 62. AC-M1-38: T-M1-47, 50, 56, 62. AC-M1-39: T-M1-57. AC-M1-40: T-M1-58, T-M2-41, 46.
AC-M1-41: T-M1-46, 49. AC-M1-42: T-M1-32, 36, 45. AC-M1-43: T-M1-60, 62.

**M2:**
AC-M2-01: T-M2-11, 23, 46. AC-M2-02: T-M2-02, 11, 20, 26, 33, 47. AC-M2-03: T-M2-02, 11, 17, 26, 47. AC-M2-04: T-M2-03, 12, 19, 22, 24, 43. AC-M2-05: T-M2-03, 24, 42, 49.
AC-M2-06: T-M2-04, 12, 19, 25, 45. AC-M2-07: T-M2-04, 12, 25. AC-M2-08: T-M2-03, 12, 24, 42. AC-M2-09: T-M2-03, 18. AC-M2-10: T-M2-05, 13, 28.
AC-M2-11: T-M2-05, 13, 17, 28, 36, 54. AC-M2-12: T-M2-40, 44, 54. AC-M2-13: T-M2-05, 13, 28, 36, 49. AC-M2-14: T-M2-01, 10, 26, 33, 57. AC-M2-15: T-M2-01, 10, 26, 53, 57.
AC-M2-16: T-M2-01, 07, 10, 26, 53, 57. AC-M2-17: T-M2-07, 14, 29, 38, 52, 57. AC-M2-18: T-M2-31, 37, 48, 58. AC-M2-19: T-M2-08, 15, 20, 30, 53, 58, 65.
AC-M2-20: T-M2-08, 15, 60, 65. AC-M2-21: T-M2-08, 15, 60, 65, 69. AC-M2-22: T-M2-06, 14, 27. AC-M2-23: T-M2-06, 27, 39, 50, 51, 56.
AC-M2-24: T-M2-06, 14. AC-M2-25: T-M2-08, 30, 50, 56. AC-M2-26: T-M2-06, 14, 34, 51, 56. AC-M2-27: T-M2-32, 34, 35.
AC-M2-28: T-M2-18, 41, 55. AC-M2-29: T-M2-59, 61, 62, 66, 69. AC-M2-30: T-M2-02, 61, 67, 69. AC-M2-31: T-M2-63, 64, 68. AC-M2-32: T-M2-17, 37, 38.

**M3:** AC-M3-01: T-M3-01, 06, 12, 17, 26. AC-M3-02: T-M3-01, 06, 11, 12, 19. AC-M3-03: T-M3-12, 18, 20, 26. AC-M3-04: T-M3-13, 17, 20, 26. AC-M3-05: T-M3-02, 06, 13, 21, 26. AC-M3-06: T-M3-02, 07, 13, 21, 26. AC-M3-07: T-M3-03, 09, 14, 22. AC-M3-08: T-M3-03, 07. AC-M3-09: T-M3-04, 08, 11, 15, 24, 27. AC-M3-10: T-M3-04, 10, 15, 27. AC-M3-11: T-M3-04, 08, 15, 23, 27. AC-M3-12: T-M3-15, 18, 23. AC-M3-13: T-M3-04, 15, 16, 17, 24, 27. AC-M3-14: T-M3-04, 16, 25, 27. AC-M3-15: T-M3-25. AC-M3-16: T-M3-05, 08. AC-M3-17: T-M3-08, 18.

**M4:** AC-M4-01: T-M4-01, 04, 05, 10, 14, 18, 22. AC-M4-02: T-M4-01, 02, 05, 10, 13, 14, 22. AC-M4-03: T-M4-01, 06, 09, 10, 17, 18, 22. AC-M4-04: T-M4-02, 06, 10, 17, 18, 22. AC-M4-05: T-M4-10, 15, 16, 22. AC-M4-06: T-M4-03, 07, 11, 14, 19, 22. AC-M4-07: T-M4-03, 07, 11, 19, 22. AC-M4-08: T-M4-08. AC-M4-09: T-M4-12. AC-M4-10: T-M4-04, 21. AC-M4-11: T-M4-13, 20.

**M5:** AC-M5-01: T-M5-01, 07, 26, 27, 38. AC-M5-02: T-M5-11, 23, 26, 38. AC-M5-03: T-M5-11, 38. AC-M5-04: T-M5-04, 10, 25, 27, 36. AC-M5-05: T-M5-02, 08, 15, 16, 28, 36. AC-M5-06: T-M5-02, 08, 16, 29, 36. AC-M5-07: T-M5-02, 08, 16, 22, 29, 34, 36. AC-M5-08: T-M5-01, 07, 17, 32. AC-M5-09: T-M5-03, 09, 18, 30, 37. AC-M5-10: T-M5-05, 11, 12, 18. AC-M5-11: T-M5-05, 12, 20, 33, 37. AC-M5-12: T-M5-04, 10, 19, 22, 31, 32, 34, 37. AC-M5-13: T-M5-22, 34, 35. AC-M5-14: T-M5-21, 25, 29, 38. AC-M5-15: T-M5-21, 24, 29, 38. AC-M5-16: T-M5-01, 05, 13, 23. AC-M5-17: T-M5-06, 14, 39. AC-M5-18: T-M5-06, 14, 39. AC-M5-19: T-M5-14, 39. AC-M5-20: T-M5-05, 13. AC-M5-21: T-M5-11, 24. AC-M5-22: T-M5-06, 14, 39.

**M6:** AC-M6-01: T-M6-01, 03, 04. AC-M6-02: T-M6-01, 04, 05. AC-M6-03: T-M6-05. AC-M6-04: T-M6-07, 08. AC-M6-05: T-M6-09. AC-M6-06: T-M6-27. AC-M6-07: T-M6-10. AC-M6-08: T-M6-13. AC-M6-09: T-M6-12. AC-M6-10: T-M6-11. AC-M6-11: T-M6-29, 30. AC-M6-12: T-M6-14, 31. AC-M6-13: T-M6-15. AC-M6-14: T-M6-16. AC-M6-15: T-M6-18, 19, 20, 21, 22, 23. AC-M6-16: T-M6-25. AC-M6-17: T-M6-02, 03, 26. AC-M6-18: T-M6-17. AC-M6-19: T-M6-17. AC-M6-20: T-M6-24. AC-M6-21: T-M6-17, 23. AC-M6-22: T-M6-02, 03, 23, 26.

**Cross-cutting:** AC-X-01: T-M6-27 plus every `tests/rls` task (T-M1-05, 25, 39, 49; T-M2-10..15; T-M3-06..08; T-M4-05..07; T-M5-07..14). AC-X-02: T-M0-04. AC-X-03: T-M0-22, T-M6-28. AC-X-04: T-M1-63, T-M6-28. AC-X-05: T-M0-21, T-M6-28. AC-X-06: T-M2-05, T-M6-28. AC-X-07: T-M1-08.

**ACs not covered by any task: none.**
