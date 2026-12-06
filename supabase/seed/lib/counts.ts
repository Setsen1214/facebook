// Demo row counts (AC-M6-15, AC-M6-20, AC-M6-21): what the seed must create, and a counter
// over every `is_demo` table, used by the seed check, the clear script and the RLS tests.
import type { SeedDb } from "./client.ts";

/** Every table with an is_demo column, children before parents (delete order). */
export const DEMO_TABLES = [
  "teen_comments", "teen_posts", "teen_friendships", "teen_groups", "parent_links", "teen_profiles",
  "context_notes", "articles", "outlets", "scam_reports", "reviews", "listings", "comments", "posts",
  "business_products", "businesses", "messages", "conversations", "reports", "invite_links",
  "user_activity_days", "sources", "waitlist_entries", "profiles",
] as const;

export const EXPECTED: Record<string, number> = {
  profiles: 38, teen_profiles: 8, businesses: 10, posts: 150, listings: 40, outlets: 5, articles: 30,
  teen_posts: 40, parent_links: 8, scam_reports: 5, context_notes: 6,
};

export async function countDemo(db: SeedDb): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of DEMO_TABLES) {
    const { count, error } = await db.from(t).select("*", { count: "exact", head: true }).eq("is_demo", true);
    if (error) throw new Error(`count ${t}: ${error.message}`);
    out[t] = count ?? 0;
  }
  return out;
}

export const totalDemo = (c: Record<string, number>) => Object.values(c).reduce((a, b) => a + b, 0);

/** Lines like `posts 150 (want 150)`; `ok` is false when an expected count differs. */
export function checkCounts(c: Record<string, number>): { ok: boolean; lines: string[] } {
  const lines = Object.entries(EXPECTED).map(([t, want]) => `${t} ${c[t] ?? 0} (want ${want})`);
  return { ok: Object.entries(EXPECTED).every(([t, want]) => c[t] === want), lines };
}
