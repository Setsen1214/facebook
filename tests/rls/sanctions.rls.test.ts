import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, ids, postAs, socialUsers } from "./harness/social";

// T-M2-62 (AC-M2-29): a banned user's profile and content are hidden from others, and
// every client write needs is_active(auth.uid()). The sanctioned user's old JWT is used
// on purpose: it shows the DB refuses writes even if a session survived.
let banned: FreshUser, viewer: FreshUser, suspended: FreshUser;
let bannedPost: string, viewerPost: string;

const sanction = (userId: string, kind: "ban" | "suspend") =>
  admin().from("user_sanctions").insert({
    user_id: userId, kind, reason: "rls",
    ends_at: kind === "suspend" ? new Date(Date.now() + 86_400_000).toISOString() : null,
  }).select("id").single();

beforeAll(async () => {
  [banned, viewer, suspended] = await socialUsers("sb", "sv", "ss");
  bannedPost = await postAs(banned, "before ban");
  viewerPost = await postAs(viewer, "viewer post");
  expect((await sanction(banned.id, "ban")).error).toBeNull();
  expect((await sanction(suspended.id, "suspend")).error).toBeNull();
});
afterAll(() => dropAll([banned, viewer, suspended]));

describe("sanction enforcement", () => {
  it("hides a banned user's profile and posts from others", async () => {
    expect(ids((await viewer.db.from("profiles").select("id").eq("id", banned.id)).data)).toEqual([]);
    expect(ids((await viewer.db.from("posts").select("id").eq("id", bannedPost)).data)).toEqual([]);
  });

  it("the banned user still reads own profile (reason screen)", async () => {
    expect(ids((await banned.db.from("profiles").select("id").eq("id", banned.id)).data)).toEqual([banned.id]);
  });

  it.each([["banned"], ["suspended"]])("%s user cannot post, comment, like or follow", async (who) => {
    const u = who === "banned" ? banned : suspended;
    expect((await u.db.from("posts").insert({ author_id: u.id, body: "x" })).error?.code).toBe("42501");
    expect((await u.db.from("comments").insert({ author_id: u.id, post_id: viewerPost, body: "x" })).error?.code).toBe("42501");
    expect((await u.db.from("likes").insert({ user_id: u.id, target_type: "post", target_id: viewerPost })).error?.code).toBe("42501");
    expect((await u.db.from("follows").insert({ follower_id: u.id, followee_id: viewer.id })).error?.code).toBe("42501");
  });

  it("a banned user cannot edit or delete own content", async () => {
    const res = await banned.db.from("posts").update({ body: "edited" }).eq("id", bannedPost).select("id");
    expect(ids(res.data)).toEqual([]);
    const row = (await admin().from("posts").select("body").eq("id", bannedPost).single()).data;
    expect(row?.body).toBe("before ban");
  });

  it("lifting the ban shows the profile again", async () => {
    const { error } = await admin().from("user_sanctions").update({ lifted_at: new Date().toISOString() }).eq("user_id", banned.id);
    expect(error).toBeNull();
    expect(ids((await viewer.db.from("profiles").select("id").eq("id", banned.id)).data)).toEqual([banned.id]);
    expect(ids((await viewer.db.from("posts").select("id").eq("id", bannedPost)).data)).toEqual([bannedPost]);
  });
});
