import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { asAal1 } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { approvedOutlet, articleAs } from "./harness/news";
import { dropAll, socialUser } from "./harness/social";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, TEEN_TABLES, worldUsers, type TeenWorld } from "./harness/teen-world";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-02, AC-M5-03, AC-M5-21: a teen reads zero Main rows from the M3/M4 tables and Main
// search, feed, directory, news and scam-check never return teen data. Staff signed in at
// aal1 count as normal users and see no teen rows.
let w: TeenWorld, adult: FreshUser;

const MAIN_TABLES: Record<string, string> = {
  listings: "id", listing_images: "id", deals: "id", reviews: "id", trust_scores: "user_id",
  outlets: "id", outlet_members: "user_id", articles: "id", context_notes: "id", note_ratings: "note_id",
  outlet_follows: "outlet_id", verifications: "user_id", article_sources: "id", article_corrections: "id",
  hashtags: "id", verified_public: "user_id",
};

beforeAll(async () => {
  adult = await socialUser("tiad");
  await articleAs(adult, await approvedOutlet(adult));
  await setTeenFlag(true);
  w = await buildTeenWorld("tiso");
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll([adult, ...worldUsers(w)]);
  await dropTeenRetained([w.conv]);
});

describe("a teen sees no Main rows", () => {
  for (const [table, col] of Object.entries(MAIN_TABLES)) {
    it(`zero rows from ${table}`, async () => {
      const { data, error } = await w.a.db.from(table as "listings").select(col).limit(5);
      expect(error).toBeNull();
      expect(data, table).toEqual([]);
    });
  }

  it("Main feed, search and directory return nothing to a teen", async () => {
    expect((await w.a.db.rpc("feed_page", {})).data ?? []).toEqual([]);
    expect((await w.a.db.rpc("search_businesses", { p_q: "a" })).data ?? []).toEqual([]);
    expect((await w.a.db.rpc("search_people", { p_q: "M2" })).data ?? []).toEqual([]);
  });
});

describe("Main surfaces return no teen data", () => {
  it("people search by a teen's name finds nothing", async () => {
    const name = (await admin().from("teen_profiles").select("display_name").eq("user_id", w.a.id).single()).data!.display_name;
    expect((await adult.db.rpc("search_people", { p_q: name })).data).toEqual([]);
    expect((await adult.db.rpc("search_posts", { p_q: "Өнөөдөр" })).data?.some((p: { id: string }) => p.id === w.post)).toBeFalsy();
  });

  it("the Main feed and scam check never include teens", async () => {
    const feed = ((await adult.db.rpc("feed_page", {})).data ?? []) as { author_id?: string }[];
    expect(feed.some((p) => [w.a.id, w.b.id].includes(p.author_id ?? ""))).toBe(false);
    const handle = (await admin().from("profiles").select("handle").eq("id", w.a.id).single()).data!.handle;
    expect((await adult.db.rpc("scam_check", { p_handle: handle })).data ?? []).toEqual([]);
  });

  it("staff at aal1 read no teen rows", async () => {
    const mod = await asAal1("moderator");
    for (const [table, col] of Object.entries(TEEN_TABLES)) {
      expect((await mod.from(table as "teen_posts").select(col).limit(5)).data, table).toEqual([]);
    }
  });
});
