import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, follow, postAs, socialUsers } from "./harness/social";

// notifications (AC-M2-17): created by triggers; owner-only read; owner sets read_at only.
let a: FreshUser, b: FreshUser;
const types = async (uid: string) =>
  ((await admin().from("notifications").select("type").eq("user_id", uid)).data ?? []).map((r) => r.type).sort();

beforeAll(async () => {
  [a, b] = await socialUsers("na", "nb");
  const handleA = (await admin().from("profiles").select("handle").eq("id", a.id).single()).data!.handle;
  await follow(b, a.id);
  const post = await postAs(a, "notify me");
  await b.db.from("likes").insert({ user_id: b.id, target_type: "post", target_id: post });
  const top = (await b.db.from("comments").insert({ post_id: post, author_id: b.id, body: "c" }).select("id").single()).data!.id;
  const own = (await a.db.from("comments").insert({ post_id: post, author_id: a.id, body: "own" }).select("id").single()).data!.id;
  await a.db.from("comments").insert({ post_id: post, author_id: a.id, body: "r", parent_id: top });
  await b.db.from("comments").insert({ post_id: post, author_id: b.id, body: "r2", parent_id: own });
  await postAs(b, `fw @${handleA}`, { repost_of: post });
  const conv = (await b.db.rpc("open_conversation", { p_other: a.id })).data as string;
  await b.db.from("messages").insert({ conversation_id: conv, sender_id: b.id, body: "hi" });
});
afterAll(() => dropAll([a, b]));

describe("notifications", () => {
  it("creates follow, like, comment, reply, repost, mention and message, never for self", async () => {
    expect(await types(a.id)).toEqual(["comment", "follow", "like", "mention", "message", "reply", "repost"]);
    expect(await types(b.id)).toEqual(["reply"]);
  });

  it("a user reads only own notifications", async () => {
    expect(((await a.db.from("notifications").select("user_id")).data ?? []).every((r) => r.user_id === a.id)).toBe(true);
    expect((await b.db.from("notifications").select("id").eq("user_id", a.id)).data).toEqual([]);
  });

  it("owner marks read; cannot change other columns; others cannot mark", async () => {
    const id = (await a.db.from("notifications").select("id").limit(1).single()).data!.id;
    expect((await b.db.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).select("id")).data).toEqual([]);
    expect((await a.db.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).select("id")).data).toHaveLength(1);
    expect((await a.db.from("notifications").update({ type: "system" }).eq("id", id)).error?.code).toBe("42501");
  });

  it("clients cannot insert or delete", async () => {
    expect((await a.db.from("notifications").insert({ user_id: a.id, type: "system" })).error?.code).toBe("42501");
    expect((await a.db.from("notifications").delete().eq("user_id", a.id)).error?.code).toBe("42501");
  });
});
