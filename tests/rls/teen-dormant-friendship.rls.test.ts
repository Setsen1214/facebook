import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs } from "./harness/social";
import { listenMessages } from "./harness/realtime";
import { approvedTeen, befriend, setBirthdate, TEEN_PASSWORD, teenPost, ubDate } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";
import { markVerified } from "./harness/users";
import { dropTeenRetained } from "./harness/teen-retained";

// M5 follow-up (child safety): when x is promoted at 16 and friend z is still a teen, their
// friendship goes dormant. In both directions nobody sees the other's profile or content,
// messages or friends the other; the row is in no friends list or parent dashboard. z's own
// promotion converts it into mutual follows. Review fix M1: their teen DM, written before
// the promotion, is hidden from both sides (REST and realtime) once x leaves the space.
teenFlagForFile();
let x: FreshUser, z: FreshUser, px: FreshUser, pz: FreshUser;
let fid: string, conv: string, zPost: string, xPost: string, liveBefore: number;
const status = async () => (await admin().from("teen_friendships").select("status").eq("id", fid).single()).data?.status;
const follows = async (a: string, b: string) =>
  (await admin().from("follows").select("follower_id").eq("follower_id", a).eq("followee_id", b)).data?.length ?? 0;

beforeAll(async () => {
  const [p, q] = [await approvedTeen("dfx"), await approvedTeen("dfz")];
  [x, px, z, pz] = [p.teen, p.parent, q.teen, q.parent];
  fid = await befriend(x.id, z.id);
  conv = (await x.db.rpc("open_teen_conversation", { p_other: z.id })).data as string;
  const probe = await listenMessages(z.email, TEEN_PASSWORD, conv);
  const sent = await x.db.from("messages").insert({ conversation_id: conv, sender_id: x.id, body: "before" });
  if (sent.error) throw new Error(`pre-promotion message failed: ${sent.error.message}`);
  liveBefore = await probe.waitFor(5000);
  await probe.stop();
  zPost = (await teenPost(z)).id;
  await setBirthdate(x.id, ubDate(16));
  await admin().rpc("promote_teens", { p_user: x.id });
  await markVerified(x.id);
  xPost = await postAs(x, "Сайн байна уу");
});
afterAll(async () => {
  await dropAll([x, z, px, pz]);
  await dropTeenRetained([conv]);
});

describe("dormant cross-space friendship", () => {
  it("is dormant, and only staff can read the row", async () => {
    expect(await status()).toBe("dormant");
    for (const [who, u] of [["promoted", x], ["teen", z], ["parent of x", px], ["parent of z", pz]] as const) {
      expect((await u.db.from("teen_friendships").select("id").eq("id", fid)).data, who).toEqual([]);
    }
    const overview = (await pz.db.rpc("parent_overview", { p_teen: z.id })).data as { friends: unknown[] };
    expect(overview.friends).toEqual([]);
    expect((await admin().rpc("teen_are_friends", { p_a: z.id, p_b: x.id })).data).toBe(false);
  });

  it("neither sees the other's profile or content", async () => {
    expect((await z.db.from("profiles").select("id").eq("id", x.id)).data).toEqual([]);
    expect((await x.db.from("profiles").select("id").eq("id", z.id)).data).toEqual([]);
    expect((await x.db.from("teen_profiles").select("user_id").eq("user_id", z.id)).data).toEqual([]);
    expect((await x.db.from("teen_posts").select("id").eq("id", zPost)).data).toEqual([]);
    expect((await z.db.from("posts").select("id").eq("id", xPost)).data).toEqual([]);
  });

  it("neither can message the other", async () => {
    expect((await x.db.rpc("open_conversation", { p_other: z.id })).error).not.toBeNull();
    expect((await z.db.rpc("open_conversation", { p_other: x.id })).error).not.toBeNull();
    expect((await z.db.rpc("open_teen_conversation", { p_other: x.id })).error).not.toBeNull();
    expect((await x.db.rpc("open_teen_conversation", { p_other: z.id })).error).not.toBeNull();
    expect((await z.db.from("messages").insert({ conversation_id: conv, sender_id: z.id, body: "hi" })).error).not.toBeNull();
    expect((await x.db.from("messages").insert({ conversation_id: conv, sender_id: x.id, body: "hi" })).error).not.toBeNull();
  });

  it("the pre-promotion teen DM is hidden from both, also over realtime", async () => {
    expect(liveBefore).toBe(1);
    for (const u of [x, z]) {
      expect((await u.db.from("messages").select("id").eq("conversation_id", conv)).data).toEqual([]);
      expect((await u.db.from("conversations").select("id").eq("id", conv)).data).toEqual([]);
    }
    const probe = await listenMessages(z.email, TEEN_PASSWORD, conv);
    await admin().from("messages").insert({ conversation_id: conv, sender_id: z.id, body: "after" });
    expect(await probe.waitFor(3000)).toBe(0);
    await probe.stop();
    const row = await admin().from("conversations").select("teen_closed_at").eq("id", conv).single();
    expect(row.data?.teen_closed_at).not.toBeNull();
  });

  it("neither can friend or follow the other", async () => {
    expect((await x.db.from("follows").insert({ follower_id: x.id, followee_id: z.id })).error).not.toBeNull();
    expect((await z.db.from("follows").insert({ follower_id: z.id, followee_id: x.id })).error).not.toBeNull();
    expect((await z.db.rpc("teen_request_friend", { p_user: x.id })).error).not.toBeNull();
    expect((await x.db.rpc("teen_request_friend", { p_user: z.id })).error).not.toBeNull();
    expect(await status()).toBe("dormant");
  });

  it("the younger user's promotion turns it into mutual follows", async () => {
    await setBirthdate(z.id, ubDate(16));
    expect((await admin().rpc("promote_teens", { p_user: z.id })).data).toBe(1);
    expect(await follows(x.id, z.id)).toBe(1);
    expect(await follows(z.id, x.id)).toBe(1);
    expect(await status()).toBe("removed");
  });
});
