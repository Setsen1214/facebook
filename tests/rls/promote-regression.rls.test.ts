import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { setBirthdate, ubDate } from "./harness/teen";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, worldUsers, type TeenWorld } from "./harness/teen-world";
import { adultContactCases } from "./harness/teen-contact";
import { dropTeenRetained } from "./harness/teen-retained";

// AC-M5-19, AC-M5-22: after a friend is promoted, the adult-contact matrix still holds for
// the remaining teen (the promoted user is now an adult too); the teen DM is hidden from
// both (review fix M1) and purged 30 days after the promotion. A teen's account deletion removes teen rows and tombstones teen DMs.
let w: TeenWorld, verified: FreshUser;

beforeAll(async () => {
  verified = await socialUser("prve");
  await setTeenFlag(true);
  w = await buildTeenWorld("prg");
  await setBirthdate(w.b.id, ubDate(16));
  await admin().rpc("promote_teens", { p_user: w.b.id });
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll([verified, ...worldUsers(w)]);
  await dropTeenRetained([w.conv]);
});

describe("after promotion", () => {
  adultContactCases(() => ({
    w,
    adults: [["promoted friend", w.b.db], ["linked parent", w.parentA.db], ["verified adult", verified.db]],
  }));

  it("the old teen DM is hidden from both and closed for sending", async () => {
    expect((await admin().from("messages").select("id").eq("conversation_id", w.conv)).data).toHaveLength(1);
    for (const u of [w.a, w.b]) {
      expect((await u.db.from("messages").select("id").eq("conversation_id", w.conv)).data).toEqual([]);
    }
    expect((await w.a.db.from("messages").insert({ conversation_id: w.conv, sender_id: w.a.id, body: "x" })).error).not.toBeNull();
  });
});

describe("promoted user's teen comments", () => {
  it("are hidden from teens once the author left the teen space (review L12)", async () => {
    expect((await admin().from("teen_comments").select("id").eq("id", w.comment)).data).toHaveLength(1);
    expect((await w.a.db.from("teen_comments").select("id").eq("id", w.comment)).data).toEqual([]);
    expect((await w.b.db.from("teen_comments").select("id").eq("id", w.comment)).data).toEqual([]);
  });
});

describe("teen account deletion", () => {
  it("anonymize_user removes the teen rows and tombstones teen DMs", async () => {
    const { a } = w;
    await admin().from("account_deletion_requests").insert({ user_id: a.id });
    expect((await admin().rpc("anonymize_user", { p_uid: a.id })).error).toBeNull();
    for (const [t, col] of [["teen_profiles", "user_id"], ["teen_settings", "teen_id"], ["teen_posts", "author_id"], ["teen_group_members", "user_id"]] as const) {
      expect((await admin().from(t as "teen_posts").select("*").eq(col as "author_id", a.id)).data, t).toEqual([]);
    }
    expect((await admin().from("teen_friendships").select("id").or(`user_lo.eq.${a.id},user_hi.eq.${a.id}`)).data).toEqual([]);
    const msgs = (await admin().from("messages").select("body, deleted_at").eq("conversation_id", w.conv).eq("sender_id", a.id)).data ?? [];
    expect(msgs.every((m) => m.body === null)).toBe(true);
    expect((await admin().from("parent_links").select("status").eq("teen_id", a.id)).data?.every((l) => l.status === "revoked")).toBe(true);
  });
});

describe("teen archive purge", () => {
  it("drops the teen conversation 30 days after a participant left", async () => {
    await admin().rpc("purge_teen_archives");
    expect((await admin().from("conversations").select("id").eq("id", w.conv)).data).toHaveLength(1);
    const old = new Date(Date.now() - 31 * 86_400_000).toISOString();
    await admin().from("conversations").update({ teen_closed_at: old }).eq("id", w.conv);
    expect((await admin().rpc("purge_teen_archives")).data).toBeGreaterThanOrEqual(1);
    expect((await admin().from("conversations").select("id").eq("id", w.conv)).data).toEqual([]);
  });
});
