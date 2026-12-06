import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { setBirthdate, ubDate } from "./harness/teen";
import { setTeenFlag } from "./harness/teen-flag";
import { buildTeenWorld, worldUsers, type TeenWorld } from "./harness/teen-world";
import { adultContactCases } from "./harness/teen-contact";

// AC-M5-19, AC-M5-22: after a friend is promoted, the adult-contact matrix still holds for
// the remaining teen (the promoted user is now an adult too); the teen DM becomes a
// read-only archive. A teen's account deletion removes teen rows and tombstones teen DMs.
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
});

describe("after promotion", () => {
  adultContactCases(() => ({
    w,
    adults: [["promoted friend", w.b.db], ["linked parent", w.parentA.db], ["verified adult", verified.db]],
  }));

  it("the old teen DM is a read-only archive for both", async () => {
    expect((await w.b.db.from("messages").select("id").eq("conversation_id", w.conv)).data).toHaveLength(1);
    expect((await w.a.db.from("messages").insert({ conversation_id: w.conv, sender_id: w.a.id, body: "x" })).error).not.toBeNull();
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
