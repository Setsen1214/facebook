import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, follow, postAs, socialUser, socialUsers } from "./harness/social";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, TEEN_TABLES, worldUsers, type TeenWorld } from "./harness/teen-world";
import { dropTeenRetained } from "./harness/teen-retained";

// Space isolation (orchestrator rule): a teen-space account reads zero Main rows from
// every M2 table, even when rows exist; and (M5) Main personas read zero rows from every
// teen table, teen DMs and teen media, with the flag on.
let a: FreshUser, b: FreshUser, unverified: FreshUser;
let w: TeenWorld;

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
  unverified = await socialUser("iu", { verified: false });
  await setTeenFlag(true);
  w = await buildTeenWorld("iso");
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll([a, b, unverified, ...worldUsers(w)]);
  await dropTeenRetained([w.conv]);
});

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

describe("main personas see no teen rows", () => {
  const mains = async () => [
    ["user_main", await as("user_main")], ["user_main_verified", await as("user_main_verified")],
    ["verified adult", a.db], ["unverified adult", unverified.db],
  ] as const;

  for (const [table, col] of Object.entries(TEEN_TABLES)) {
    it(`zero rows from ${table}`, async () => {
      expect((await admin().from(table as "teen_posts").select(col).limit(1)).data?.length, `${table} fixture`).toBe(1);
      for (const [who, db] of await mains()) {
        const { data, error } = await db.from(table as "teen_posts").select(col).limit(5);
        expect(error, who).toBeNull();
        expect(data, `${who} ${table}`).toEqual([]);
      }
    });
  }

  it("zero teen conversations, messages, media and signup state", async () => {
    for (const [who, db] of await mains()) {
      expect((await db.from("conversations").select("id").eq("id", w.conv)).data, who).toEqual([]);
      expect((await db.from("messages").select("id").eq("id", w.message)).data, who).toEqual([]);
      expect((await db.storage.from("teen-media").download(w.mediaPath)).data, who).toBeNull();
      expect((await db.from("teen_signup_state").select("cap")).error, who).not.toBeNull();
    }
  });

  it("the linked parent reads no teen profile, post, image, comment, group, block, DM or media", async () => {
    const p = w.parentA.db;
    for (const t of ["teen_profiles", "teen_posts", "teen_post_images", "teen_comments", "teen_groups", "teen_blocks"]) {
      expect((await p.from(t as "teen_posts").select(TEEN_TABLES[t]!).limit(5)).data, t).toEqual([]);
    }
    expect((await p.from("messages").select("id").eq("conversation_id", w.conv)).data).toEqual([]);
    expect((await p.storage.from("teen-media").download(w.mediaPath)).data).toBeNull();
  });
});
