// Personal data export sections (AC-M1-19, PDPL; M6: every user-data table since M1).
// Each section reads the caller's own rows (`owner` columns, OR-ed) with the user's client,
// so RLS also applies. Columns exclude storage paths, hashes, tokens, reviewer and staff
// ids, and other users' private data. tests/rls/export-sections.rls.test.ts runs every
// section as a real user; tests/unit/services/export.test.ts checks the table coverage.
// user_activity_days is exported through its owner-select policy (orchestrator decision 1).
// Review fix M4: `rpc` sections come from export_my_rows() (SECURITY DEFINER, auth.uid()
// only, same columns), because RLS hides them from their own author under a block, after
// leaving the teen space, or with the teen_space flag off.

export type ExportSection = { key: string; table: string; columns: string; owner: string[]; rpc?: true };

export const EXPORT_SECTIONS: ExportSection[] = [
  { key: "verification", table: "verifications", columns: "verified, verified_at, method, reason, rejection_count, locked", owner: ["user_id"] },
  { key: "verificationRequests", table: "verification_requests", columns: "status, submitted_at, decided_at, reason_code", owner: ["user_id"] },
  { key: "blocks", table: "blocks", columns: "blocked_id, created_at", owner: ["blocker_id"] },
  { key: "mutes", table: "mutes", columns: "muted_id, created_at", owner: ["muter_id"] },
  { key: "following", table: "follows", columns: "followee_id, created_at", owner: ["follower_id"] },
  { key: "posts", table: "posts", columns: "id, kind, body, status, created_at, edited_at", owner: ["author_id"] },
  { key: "comments", table: "comments", columns: "id, post_id, body, status, created_at", owner: ["author_id"] },
  { key: "likes", table: "likes", columns: "target_type, target_id, created_at", owner: ["user_id"] },
  { key: "messagesSent", table: "messages", columns: "conversation_id, body, created_at, deleted_at", owner: ["sender_id"], rpc: true },
  { key: "notifications", table: "notifications", columns: "type, target_type, created_at, read_at", owner: ["user_id"] },
  { key: "reportsFiled", table: "reports", columns: "target_type, reason, note, status, created_at", owner: ["reporter_id"] },
  { key: "businesses", table: "businesses", columns: "id, name, bio, city, contact_kind, contact_value, status, created_at", owner: ["owner_id"] },
  { key: "listings", table: "listings", columns: "id, title, description, price_mnt, city, condition, status, created_at", owner: ["seller_id"] },
  { key: "deals", table: "deals", columns: "listing_id, created_at, completed_at", owner: ["buyer_id", "seller_id"] },
  { key: "reviewsWritten", table: "reviews", columns: "deal_id, stars, body, created_at", owner: ["author_id"] },
  { key: "scamReports", table: "scam_reports", columns: "scam_type, subject_kind, description, status, created_at", owner: ["reporter_id"] },
  { key: "scamResponses", table: "scam_responses", columns: "report_id, kind, body, status, created_at", owner: ["author_id"] },
  { key: "outletMemberships", table: "outlet_members", columns: "outlet_id, role, created_at", owner: ["user_id"] },
  { key: "articles", table: "articles", columns: "id, outlet_id, title, body, status, created_at", owner: ["author_id"] },
  { key: "outletFollows", table: "outlet_follows", columns: "outlet_id, created_at", owner: ["user_id"] },
  { key: "contextNotes", table: "context_notes", columns: "article_id, body, status, created_at", owner: ["author_id"] },
  { key: "noteRatings", table: "note_ratings", columns: "note_id, helpful, created_at", owner: ["rater_id"] },
  { key: "teenProfile", table: "teen_profiles", columns: "display_name, hobbies, approved_at, created_at", owner: ["user_id"], rpc: true },
  { key: "teenSettings", table: "teen_settings", columns: "friend_requests_allowed, group_join_allowed, dm_allowed, updated_at", owner: ["teen_id"], rpc: true },
  { key: "parentLinks", table: "parent_links", columns: "status, created_at, decided_at, approved_at, revoke_reason", owner: ["teen_id", "parent_id"], rpc: true },
  { key: "teenFriendships", table: "teen_friendships", columns: "status, created_at", owner: ["user_lo", "user_hi"], rpc: true },
  { key: "teenBlocks", table: "teen_blocks", columns: "blocked_id, created_at", owner: ["blocker_id"], rpc: true },
  { key: "teenGroups", table: "teen_group_members", columns: "group_id, role, created_at", owner: ["user_id"], rpc: true },
  { key: "teenPosts", table: "teen_posts", columns: "kind, body, status, created_at", owner: ["author_id"], rpc: true },
  { key: "teenComments", table: "teen_comments", columns: "post_id, body, status, created_at", owner: ["author_id"], rpc: true },
  { key: "invites", table: "invite_links", columns: "code, created_at", owner: ["owner_id"] },
  { key: "activityDays", table: "user_activity_days", columns: "day", owner: ["user_id"] },
];

/** Sections read with a table query (the rest come from export_my_rows). */
export const TABLE_SECTIONS = EXPORT_SECTIONS.filter((s) => !s.rpc);
export const RPC_SECTIONS = EXPORT_SECTIONS.filter((s) => s.rpc);

/** PostgREST filter for the owner columns: `.eq` for one, `.or` for several. */
export const ownerFilter = (s: ExportSection, uid: string) => s.owner.map((c) => `${c}.eq.${uid}`).join(",");
