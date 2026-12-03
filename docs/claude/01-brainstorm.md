# 01 — Brainstorm: Mongolian verified-identity social network

Status: STEP 1 output. Waiting for the user's answers. Source: the `brainstormer` agent (Opus).

## 1. Summary

This is a social network for Mongolia where every account is a real, ID-verified person. It is a startup and a class project at the same time. A team of 4 builds it on GitHub. It has 10 parts:

- auth and admin
- growth and referral tracking
- ID verification
- main network
- marketplace with scam checks
- teen space (ages 13–15) with parent linking
- verified news with bridging context notes
- admin queues and metrics
- invites and hardening
- infinite scroll and a removable demo seed

The hard parts are legal and safety constraints, not CRUD:

- Mongolian PDPL: consent, minimum data, ID images deleted after review, no data abroad without consent, export and delete.
- Age-based separation that adults cannot cross.
- Moderation workflows.

Scope is about 3–5x what a 4-person team usually ships in one term.

### Process conflicts

1. **Docs location.** The brief says `docs/spec.md`, but CLAUDE.md says `docs/claude/`. Proposal: use `docs/claude/` only.
2. **"Build without stopping."** The 3 STOPs stay: brainstorm, spec, plan. After the plan is approved, execution runs straight through, in batches with checks between them.
3. **STRUCTURE.md vs Server Actions.**
   - Keep the `src/` layers: `server/services`, `server/db`, `server/validators`.
   - Add `src/server/actions/<resource>.actions.ts` as thin adapters: Zod parse, then service call, then `ok()`/`fail()`.
   - Reads use Server Components that call services.
   - Use `app/api` routes only where HTTP is needed: QR PNG, export, cron, stats JSON, scroll pagination, health.
4. **100-line rule.** Proposal:
   - Exclude the generated `database.types.ts`.
   - Keep SQL migrations under 100 lines, one per table or policy group.
   - Split i18n per feature (`src/lib/i18n/mn/<feature>.ts`).
5. **Brand.** The app cannot use the name "Facebook", because it is a trademark.

## 2. Approaches

### A. Scope phasing

| Option | Summary | Verdict |
|---|---|---|
| A1 | All 10 parts breadth-first | Nothing is deployable until the end. High risk. |
| **A2** | Staged releases, each one deployable | **Recommended** |
| A3 | Thin MVP only | Fails the brief |

A2 milestones:
- **M0:** Foundation. Repo, CI, structure, Supabase, RLS test harness, i18n, UI kit.
- **M1:** Parts 1–3 plus admin basics (verification queue, audit log, roles).
- **M2:** Part 4 core, reports queue, infinite scroll on the feed.
- **M3:** Part 5 (trading and Scam check).
- **M4:** Part 7 (news and context notes).
- **M5:** Part 6 (teen space), behind a feature flag until a safety and legal review.
- **M6:** Part 9 hardening, demo seed, metrics, README, deploy docs.

### B. Data access

**B1 (recommended): hybrid of Server Actions and services.** See conflict 3.

**B2: strict STRUCTURE.md.** It needs about 2x the files.

In both options, services use the request-scoped Supabase client with the user's JWT, so RLS always applies. The service-role key is used only in seed scripts, cron jobs and a few audited admin services.

### C. Rate-limit storage

**C1 (recommended): a Postgres table.** A `security definer` function `check_rate_limit(key, window, max)` enforces the limits, and pg_cron cleans up old rows.

**C2: Upstash.** It adds a vendor and stores data abroad.

Note: Supabase Auth's built-in limits do not cover "5 failed logins per 15 min", so that rule needs a custom check.

### D. Promotion at age 16

Recommended: run the `promote_teens()` SQL function in two places:
- a daily `pg_cron` job, which is the source of truth
- at login, as a safety net

**Recommendation: A2 + B1 + C1 + D (pg_cron + login check).**

## 3. Risks (ranked)

1. **Scope vs deadline.** Fix: A2 milestones, an agreed cut line, one owner per part.
2. **Child safety and age assurance.** Birthdate is self-declared, and most teens have no ID card. Fixes:
   - The parent is ID-verified and attests the teen's birthdate.
   - The no-adult-contact rule is enforced in RLS and DB constraints.
   - RLS tests cover every cross-space path.
   - There is a grooming escalation path.
3. **Data abroad (PDPL).** Supabase has no Mongolia region. Vercel and the email provider are also abroad. Fixes:
   - A separate, logged cross-border consent that lists each processor and its country.
   - Legal review.
4. **ID images and ID numbers.** Fixes:
   - Store images in a private bucket and give reviewers only short-lived signed URLs.
   - Delete images on decision, plus a cron that deletes anything older than N days.
   - Write an audit log entry for every view.
   - The register number is brute-forceable, so a plain salted hash is not enough. Use HMAC-SHA256 with a server-only pepper.
5. **Defamation on Scam check.** Fixes:
   - Show only upheld reports, and require evidence.
   - Let the accused respond and appeal.
   - Mask phone numbers.
   - Show a disclaimer.
6. **Moderation staffing.** There are 5 queues, and teen posts are pre-moderated. Fixes: an SLA per queue, queue age shown on the dashboard, and a cap on teen signups.
7. **Email limits.** Supabase's built-in SMTP is not fit for production. Fix: custom SMTP such as Resend. Add it to the consent list.
8. **Vercel Hobby is non-commercial.** Fix: move to Pro before launch.
9. **Supabase free tier.** Limits: 500 MB DB, 1 GB storage, the project pauses after 7 days without activity, and there are no backups. Fixes: compress images on the client, and move to Pro before real users arrive.
10. **Context-note bridging.** Fixes:
    - Use a simplified 2-cluster agreement split.
    - Require N "helpful" ratings in each cluster.
    - Handle cold start with seeded demo raters.
11. **100-line friction.** Decide the exclusions now.
12. **Role escalation.** Fixes:
    - Store roles in a table that only the service role can write.
    - Check roles server-side and audit every admin action.
    - Require MFA for admins.
    - Enforce the 8h inactivity check in middleware.
13. **Account delete vs retained records.** Deleting an account conflicts with keeping scam reports, audit logs and reviews. Fix: anonymize instead of cascade-delete.
14. **Political ads.** Fix: build no ads system in v1.
15. **Team migration collisions.** Fixes: Supabase CLI with local Docker, timestamped migrations, CI that runs the RLS tests.

## 4. Questions (defaults in parentheses)

See the chat message or the list below. Answers are recorded in `02-spec.md`.

**Project and team**
- Q1. Deadline, demo date and graded parts? (Default: demo in about 10 weeks. Parts 1–4 and 8 must work. Parts 5–7 can be beta.)
- Q2. Name, brand and domain? (Default: a working name from you. Use `*.vercel.app` until a `.mn` domain exists.)
- Q3. Team roles? (Default: A = auth, verification and admin. B = feed, DMs and notifications. C = marketplace and news. D = teen space, growth, seed and tests.)
- Q4. Hybrid Server Actions + STRUCTURE.md? (Default: yes.)
- Q5. 100-line rule scope? (Default: TS/TSX only. Generated types are excluded. SQL is split per table. i18n is split per feature.)
- Q6. Docs location? (Default: `docs/claude/` only.)
- Q7. GitHub setup? (Default: org repo, protected `main`, 1 review plus green CI, squash merge.)
- Q8. CI scope? (Default: lint, typecheck, Vitest and RLS tests on every PR. A Playwright smoke subset on PR, and the full suite nightly.)

**Infrastructure**
- Q9. Supabase region? (Default: Seoul `ap-northeast-2`.)
- Q10. Paid plans? (Default: free tiers during class. Pro plans before public launch.)
- Q11. Email provider? (Default: Resend via SMTP.)

**Legal and privacy**
- Q12. Use phone numbers? (Default: no phone on accounts. Phones in scam reports are stored only as an HMAC and never displayed.)
- Q13. Lawyer review before launch? (Default: yes. The class demo uses demo data only.)
- Q14. Retention periods? (Default: ID images 7 days at most. Rejection metadata 1 year. Audit logs 2 years. Deleted accounts anonymized within 30 days.)
- Q15. Is cross-border consent required for signup? (Default: yes, a separate checkbox, logged with a version.)

**Verification and teens**
- Q16. How are teens verified? (Default: the teen self-declares a birthdate. The ID-verified parent attests it. No teen ID upload.)
- Q17. Can one parent link several teens, and can a teen link 2 parents? (Default: yes to both.)
- Q18. Should the teen space launch publicly? (Default: behind a flag, demo only, until legal review and staffing exist.)
- Q19. Do teens have DMs? (Default: yes, between accepted friends only.)
- Q20. Moderators and SLAs? (Default: 2 moderators and 1 admin. Verification SLA 48h. Teen SLA 12h.)
- Q21. Should the reviewer check the birthdate embedded in the register number? (Default: yes, manually.)

**Security**
- Q22. MFA? (Default: required for admins and moderators, optional for users.)
- Q23. Rate-limit storage? (Default: Postgres.)
- Q24. Age-16 promotion? (Default: pg_cron plus a login check.)

**Product**
- Q25. Business owners? (Default: a verified person owns at most 3 businesses.)
- Q26. Payments or escrow? (Default: no.)
- Q27. Trust score formula? (Default: starts at 50, bounded 0–100, formula shown publicly.)
- Q28. Any ads system? (Default: none in v1.)
- Q29. Proof for news outlets, and who can write context notes? (Default: an application with a registration certificate. Any verified user can write notes.)
- Q30. Notification channels? (Default: in-app plus realtime only.)
- Q31. Languages? (Default: Mongolian only, with an i18n-ready structure.)
- Q32. Search? (Default: `pg_trgm` trigram search.)
- Q33. Are invites required to sign up? (Default: no. Invites are optional and tracked as referral sources.)
