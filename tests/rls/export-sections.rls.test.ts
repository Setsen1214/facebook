import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ownerFilter, RPC_SECTIONS, TABLE_SECTIONS } from "@/lib/export-sections";
import { sql, type Db } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs, socialUser } from "./harness/social";
import { approvedTeen, teenPost } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// Export sections (AC-M1-19, M6 extension): every section query runs as a real Main user
// and a real teen without a column-grant or RLS error, and returns only the caller's rows.
teenFlagForFile();
let adult: FreshUser, other: FreshUser, teen: FreshUser, parent: FreshUser;

beforeAll(async () => {
  [adult, other] = [await socialUser("exa"), await socialUser("exo")];
  ({ teen, parent } = await approvedTeen("ext"));
  await postAs(adult, "Миний пост");
  await postAs(other, "Өөр хүний пост");
  await teenPost(teen);
  await sql(`insert into public.user_activity_days (user_id, day) values ('${adult.id}', '2026-01-02'), ('${other.id}', '2026-01-02') on conflict do nothing`);
});
afterAll(() => dropAll([adult, other, teen, parent]));

async function runAll(db: Db, uid: string) {
  const out: Record<string, Record<string, unknown>[]> = {};
  const errors: string[] = [];
  for (const s of TABLE_SECTIONS) {
    const r = await db.from(s.table as "posts").select(s.columns).or(ownerFilter(s, uid)).limit(50);
    if (r.error) errors.push(`${s.key}: ${r.error.message}`);
    out[s.key] = (r.data ?? []) as unknown as Record<string, unknown>[];
  }
  const own = await db.rpc("export_my_rows");
  if (own.error) errors.push(`export_my_rows: ${own.error.message}`);
  const rows = (own.data ?? {}) as unknown as Record<string, Record<string, unknown>[]>;
  for (const s of RPC_SECTIONS) {
    out[s.key] = rows[s.key] ?? [];
    for (const row of out[s.key]!) expect(Object.keys(row).sort(), s.key).toEqual(s.columns.split(", ").sort());
  }
  expect(errors).toEqual([]);
  return out;
}

describe("export sections", () => {
  it("every section works for a Main user and holds only own rows", async () => {
    const out = await runAll(adult.db, adult.id);
    expect(out.posts?.map((p) => p.body)).toEqual(["Миний пост"]);
    expect(out.verification).toHaveLength(1);
    expect(out.activityDays?.map((r) => r.day)).toContain("2026-01-02");
    expect(out.activityDays?.every((r) => r.day !== undefined)).toBe(true);
  });

  it("every section works for a teen", async () => {
    const out = await runAll(teen.db, teen.id);
    expect(out.teenPosts).toHaveLength(1);
    expect(out.teenSettings).toHaveLength(1);
    expect(out.parentLinks).toHaveLength(1);
  });

  it("every section works for a linked parent", async () => {
    const out = await runAll(parent.db, parent.id);
    expect(out.parentLinks).toHaveLength(1);
  });
});
