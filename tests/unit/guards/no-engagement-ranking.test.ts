import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// T-M6-28 (AC-X-06, spec non-goal): no engagement-based ranking. No query in src/ or in a
// migration orders by likes, comments, reposts or views; feeds order by time (and follow
// tier), news by publish time.
const ENGAGEMENT = "(like_count|comment_count|likes|comments|repost|views?|engagement|popular)";
const SQL_ORDER = new RegExp(`order\\s+by[^;]*?\\b${ENGAGEMENT}\\b`, "i");
const TS_ORDER = new RegExp(`\\.order\\(\\s*["'\`]${ENGAGEMENT}`, "i");

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full, ext) : ext.test(name) ? [full] : [];
  });
}

describe("no engagement ranking (AC-X-06)", () => {
  it("no TypeScript query orders by an engagement column", () => {
    const hits = files("src", /\.tsx?$/).filter((f) => !f.endsWith("database.types.ts") && TS_ORDER.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("no SQL function or view orders by an engagement column", () => {
    const hits = files("supabase/migrations", /\.sql$/).filter((f) => SQL_ORDER.test(readFileSync(f, "utf8").replace(/--.*$/gm, "")));
    expect(hits).toEqual([]);
  });

  it("the main feed orders by follow tier and time only", () => {
    const feed = files("supabase/migrations", /feed_page.*\.sql$|fn_feed.*\.sql$/).map((f) => readFileSync(f, "utf8")).join("\n");
    expect(feed).toMatch(/order by b\.tier, b\.created_at desc, b\.id desc/);
  });
});
