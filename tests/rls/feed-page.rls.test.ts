import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, follow, seedPost, socialUsers } from "./harness/social";

// feed_page (AC-M2-10, AC-M2-11): followed and own posts first, then others, newest first;
// counts never change the order; keyset pages have no gaps or duplicates (50 posts).
type Row = { id: string; tier: number; created_at: string; author_id: string };
let viewer: FreshUser, followed: FreshUser, stranger: FreshUser;
const followedIds: string[] = [];
const strangerIds: string[] = [];
let viral: string, own: string;
const t0 = Date.now() - 3_600_000;
const at = (i: number) => new Date(t0 + i * 1000).toISOString();

async function walk(db: FreshUser["db"], limit = 15): Promise<Row[][]> {
  const pages: Row[][] = [];
  let cursor: Row | undefined;
  for (;;) {
    const { data, error } = await db.rpc("feed_page", {
      p_limit: limit, p_tier: cursor?.tier, p_ts: cursor?.created_at, p_id: cursor?.id,
    });
    expect(error).toBeNull();
    const rows = (data ?? []) as Row[];
    if (rows.length) pages.push(rows);
    if (rows.length < limit) return pages;
    cursor = rows[rows.length - 1];
  }
}

beforeAll(async () => {
  [viewer, followed, stranger] = await socialUsers("fv", "ff", "fs");
  await follow(viewer, followed.id);
  for (let i = 0; i < 20; i++) followedIds.push(await seedPost(followed.id, `f${i}`, at(i)));
  for (let i = 0; i < 29; i++) strangerIds.push(await seedPost(stranger.id, `s${i}`, at(100 + i)));
  own = await seedPost(viewer.id, "own", at(50));
  viral = strangerIds[0]!;
  await admin().from("posts").update({ like_count: 100000, comment_count: 5000 }).eq("id", viral);
});
afterAll(() => dropAll([viewer, followed, stranger]));

describe("feed_page", () => {
  it("pages of 15 cover all 50 posts with no gaps or duplicates", async () => {
    const pages = await walk(viewer.db);
    const all = pages.flat().map((r) => r.id);
    expect(new Set(all).size).toBe(all.length);
    const mine = [own, ...followedIds, ...strangerIds];
    expect(all.filter((id) => mine.includes(id)).sort()).toEqual([...mine].sort());
    expect(pages[0]).toHaveLength(15);
  });

  it("followed and own posts come first, newest first, then others newest first", async () => {
    const order = (await walk(viewer.db)).flat().map((r) => r.id);
    const ours = order.filter((id) => id === own || followedIds.includes(id) || strangerIds.includes(id));
    const tier0 = [own, ...[...followedIds].reverse()];
    tier0.sort((x, y) => (x === own ? -1 : y === own ? 1 : 0));
    expect(ours.slice(0, 21)).toEqual(tier0);
    expect(ours.slice(21)).toEqual([...strangerIds].reverse());
  });

  it("a viral non-followed post does not jump ahead", async () => {
    const order = (await walk(viewer.db)).flat().map((r) => r.id);
    expect(order.indexOf(viral)).toBeGreaterThan(order.indexOf(followedIds[0]!));
  });

  it("excludes blocked authors and removed posts", async () => {
    await admin().from("posts").update({ status: "removed" }).eq("id", strangerIds[5]!);
    await viewer.db.from("blocks").insert({ blocker_id: viewer.id, blocked_id: followed.id });
    const order = (await walk(viewer.db, 20)).flat().map((r) => r.id);
    expect(order).not.toContain(strangerIds[5]);
    for (const id of followedIds) expect(order).not.toContain(id);
    await viewer.db.from("blocks").delete().eq("blocked_id", followed.id);
  });

  it("a teen gets an empty feed", async () => {
    const { data } = await (await as("teen")).rpc("feed_page", { p_limit: 51 });
    expect(data).toEqual([]);
  });
});
