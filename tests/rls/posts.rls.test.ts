import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, ids, postAs, socialUser, socialUsers } from "./harness/social";

// posts and post_images RLS (AC-M1-29, AC-M2-04, AC-M2-05, AC-M2-08, AC-M2-09, AC-M2-29).
let a: FreshUser, b: FreshUser, unverified: FreshUser;
let postA: string;
const img = (u: FreshUser, post: string, position: number) =>
  u.db.from("post_images").insert({ post_id: post, position, path: `posts/${u.id}/${crypto.randomUUID()}.webp` });

beforeAll(async () => {
  [a, b] = await socialUsers("qa", "qb");
  unverified = await socialUser("qu", { verified: false });
  postA = await postAs(a, "Сайн уу #Монгол #tech_2026 #" + "x".repeat(31), { kind: "supplier" });
});
afterAll(() => dropAll([a, b, unverified]));

describe("posts", () => {
  it("unverified and teen users cannot post", async () => {
    expect((await unverified.db.from("posts").insert({ author_id: unverified.id, body: "x" })).error?.code).toBe("42501");
    expect((await (await as("teen")).from("posts").insert({ body: "x" })).error?.code).toBe("42501");
  });

  it("2000 chars pass, 2001 are rejected", async () => {
    expect((await a.db.from("posts").insert({ author_id: a.id, body: "я".repeat(2000) })).error).toBeNull();
    expect((await a.db.from("posts").insert({ author_id: a.id, body: "я".repeat(2001) })).error).not.toBeNull();
  });

  it("clients cannot set status, counters or is_demo", async () => {
    for (const extra of [{ status: "hidden" }, { like_count: 5 }, { is_demo: true }]) {
      expect((await a.db.from("posts").insert({ author_id: a.id, body: "x", ...extra })).error?.code).toBe("42501");
    }
  });

  it("extracts hashtags (Cyrillic, max 30 chars)", async () => {
    const { data } = await admin().from("post_hashtags").select("hashtags(tag)").eq("post_id", postA);
    const tags = (data ?? []).map((r) => (r.hashtags as unknown as { tag: string }).tag).sort();
    expect(tags).toEqual(["tech_2026", "монгол"]);
  });

  it("accepts 4 images and rejects a 5th; only the author adds images", async () => {
    for (const p of [0, 1, 2, 3]) expect((await img(a, postA, p)).error).toBeNull();
    expect((await img(a, postA, 4)).error).not.toBeNull();
    const empty = await postAs(a, "no images yet");
    expect((await img(b, empty, 0)).error?.code).toBe("42501");
  });

  it("owner edits within 15 minutes; edited_at is set; later edits fail", async () => {
    const { data } = await a.db.from("posts").update({ body: "edited" }).eq("id", postA).select("edited_at").single();
    expect(data?.edited_at).not.toBeNull();
    const old = await postAs(a, "old");
    await admin().from("posts").update({ created_at: new Date(Date.now() - 16 * 60_000).toISOString() }).eq("id", old);
    expect((await a.db.from("posts").update({ body: "late" }).eq("id", old)).error?.code).toBe("42501");
  });

  it("others cannot edit; owner may only soft-delete, not hide or restore", async () => {
    expect((await b.db.from("posts").update({ body: "x" }).eq("id", postA).select("id")).data).toEqual([]);
    expect((await a.db.from("posts").update({ status: "hidden" }).eq("id", postA)).error?.code).toBe("42501");
    const gone = await postAs(a, "to remove");
    expect((await a.db.from("posts").update({ status: "removed" }).eq("id", gone)).error).toBeNull();
    expect(ids((await b.db.from("posts").select("id").eq("id", gone)).data)).toEqual([]);
    expect(ids((await a.db.from("posts").select("id").eq("id", gone)).data)).toEqual([gone]);
    expect((await a.db.from("posts").update({ status: "visible" }).eq("id", gone)).error?.code).toBe("42501");
  });

  it("repost of a visible post works; of a hidden or removed post is rejected", async () => {
    expect((await b.db.from("posts").insert({ author_id: b.id, body: "fw", repost_of: postA })).error).toBeNull();
    const hidden = await postAs(a, "hidden soon");
    await admin().from("posts").update({ status: "hidden" }).eq("id", hidden);
    expect((await b.db.from("posts").insert({ author_id: b.id, body: "fw", repost_of: hidden })).error).not.toBeNull();
    expect((await a.db.from("posts").insert({ author_id: a.id, body: "self fw", repost_of: hidden })).error).not.toBeNull();
  });

  it("a banned author's posts are hidden from others", async () => {
    const sid = (await admin().from("user_sanctions").insert({ user_id: a.id, kind: "ban", reason: "test" }).select("id").single()).data!.id;
    expect(ids((await b.db.from("posts").select("id").eq("id", postA)).data)).toEqual([]);
    await admin().from("user_sanctions").delete().eq("id", sid);
    expect(ids((await b.db.from("posts").select("id").eq("id", postA)).data)).toEqual([postA]);
  });

  it("delete is not granted (soft delete only); anon has no access", async () => {
    expect((await a.db.from("posts").delete().eq("id", postA)).error?.code).toBe("42501");
    expect((await (await as("anon")).from("posts").select("id")).error?.code).toBe("42501");
  });
});
