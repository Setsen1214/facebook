import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, socialUsers } from "./harness/social";
import { approvedTeen, teenPost } from "./harness/teen";
import { setTeenFlag } from "./harness/teen-flag";

// Review fix M4: export_my_rows() returns the caller's own rows that RLS hides from them:
// sent messages in a blocked conversation, and teen data while the teen_space flag is off.
// It never returns another user's message body.
let a: FreshUser, b: FreshUser, teen: FreshUser, parent: FreshUser;
type Rows = Record<string, Record<string, unknown>[]>;
const rows = async (u: FreshUser) => {
  const r = await u.db.rpc("export_my_rows");
  if (r.error) throw new Error(r.error.message);
  return r.data as unknown as Rows;
};

beforeAll(async () => {
  [a, b] = await socialUsers("exra", "exrb");
  const conv = (await a.db.rpc("open_conversation", { p_other: b.id })).data as string;
  await a.db.from("messages").insert({ conversation_id: conv, sender_id: a.id, body: "a-wrote-this" });
  await b.db.from("messages").insert({ conversation_id: conv, sender_id: b.id, body: "b-wrote-this" });
  await block(b, a.id);
  await setTeenFlag(true);
  ({ teen, parent } = await approvedTeen("exrt"));
  await teenPost(teen);
  await setTeenFlag(false);
});
afterAll(async () => {
  await setTeenFlag(false);
  await dropAll([a, b, teen, parent]);
});

describe("export_my_rows", () => {
  it("returns sent messages in a blocked conversation, only the caller's own", async () => {
    expect((await a.db.from("messages").select("id").eq("sender_id", a.id)).data).toEqual([]);
    for (const [u, mine, theirs] of [[a, "a-wrote-this", "b-wrote-this"], [b, "b-wrote-this", "a-wrote-this"]] as const) {
      const sent = (await rows(u)).messagesSent!.map((m) => m.body);
      expect(sent).toEqual([mine]);
      expect(JSON.stringify(await rows(u))).not.toContain(theirs);
    }
  });

  it("returns teen rows with the teen_space flag off", async () => {
    expect((await teen.db.from("teen_posts").select("id").eq("author_id", teen.id)).data ?? []).toEqual([]);
    const out = await rows(teen);
    expect(out.teenPosts).toHaveLength(1);
    expect(out.teenProfile).toHaveLength(1);
    expect(out.teenSettings).toHaveLength(1);
    expect(out.parentLinks).toHaveLength(1);
    expect((await rows(parent)).parentLinks).toHaveLength(1);
    expect((await rows(parent)).teenPosts).toEqual([]);
  });

  it("anon cannot call it", async () => {
    expect((await anon().rpc("export_my_rows")).error).not.toBeNull();
  });
});
