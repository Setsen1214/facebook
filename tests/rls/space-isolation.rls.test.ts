import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, follow, postAs, socialUsers } from "./harness/social";

// Space isolation (orchestrator rule): a teen-space account reads zero Main rows from
// every M2 table, even when rows exist.
let a: FreshUser, b: FreshUser;

const TABLES = [
  "posts", "post_images", "post_hashtags", "comments", "likes", "follows", "blocks", "mutes",
  "businesses", "business_products", "conversations", "messages", "notifications", "reports",
  "moderation_actions",
] as const;

beforeAll(async () => {
  [a, b] = await socialUsers("ia", "ib");
  await follow(b, a.id);
  const post = await postAs(a, "Main only #main");
  await a.db.from("post_images").insert({ post_id: post, position: 0, path: `posts/${a.id}/${crypto.randomUUID()}.webp` });
  await b.db.from("comments").insert({ post_id: post, author_id: b.id, body: "c" });
  await b.db.from("likes").insert({ user_id: b.id, target_type: "post", target_id: post });
  const cat = (await admin().from("categories").select("id").eq("kind", "business").eq("slug", "food").single()).data!.id;
  const biz = (await a.db.from("businesses").insert({ owner_id: a.id, name: "Main biz", category_id: cat }).select("id").single()).data!.id;
  await a.db.from("business_products").insert({ business_id: biz, name: "p", price_mnt: 1 });
  const conv = (await a.db.rpc("open_conversation", { p_other: b.id })).data as string;
  await a.db.from("messages").insert({ conversation_id: conv, sender_id: a.id, body: "hi" });
  await b.db.from("reports").insert({ reporter_id: b.id, target_type: "post", target_id: post, reason: "spam" });
});
afterAll(() => dropAll([a, b]));

describe("teen space isolation", () => {
  it("Main rows exist for the fixture", async () => {
    for (const t of TABLES.slice(0, 6)) {
      const { count } = await admin().from(t).select("*", { count: "exact", head: true });
      expect(count, t).toBeGreaterThan(0);
    }
  });

  for (const table of TABLES) {
    it(`a teen reads zero rows from ${table}`, async () => {
      const cols = table === "reports" ? "id" : "*"; // reports: column grants exclude staff fields
      const { data, error } = await (await as("teen")).from(table).select(cols).limit(5);
      expect(error).toBeNull();
      expect(data, table).toEqual([]);
    });
  }

  it("a teen cannot see Main profiles, run feed or search", async () => {
    const teen = await as("teen");
    expect((await teen.from("profiles").select("id").in("id", [a.id, b.id])).data).toEqual([]);
    expect((await teen.rpc("search_people", { p_q: "M2 ia" })).data).toEqual([]);
    expect((await teen.rpc("search_posts", { p_q: "#main" })).data).toEqual([]);
  });
});
