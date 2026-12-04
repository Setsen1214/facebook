import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, socialUsers } from "./harness/social";
import { PERSONAS } from "./harness/users";

// messages RLS (AC-M2-22..26): participants only, read_at by recipient, deleted_at by
// sender, block hides and stops messages, no staff or parent access.
let a: FreshUser, b: FreshUser, c: FreshUser;
let conv: string, msg: string;
const send = (u: FreshUser, body: string | null, image_path?: string) =>
  u.db.from("messages").insert({ conversation_id: conv, sender_id: u.id, body, image_path }).select("id").single();
const visible = async (db: FreshUser["db"]) => ((await db.from("messages").select("id").eq("conversation_id", conv)).data ?? []).length;

beforeAll(async () => {
  [a, b, c] = await socialUsers("ma", "mb", "mc");
  conv = (await a.db.rpc("open_conversation", { p_other: b.id })).data as string;
  msg = (await send(a, "Сайн уу")).data!.id;
});
afterAll(() => dropAll([a, b, c]));

describe("messages", () => {
  it("participants send and read", async () => {
    expect((await send(b, "Сайн")).error).toBeNull();
    expect(await visible(a.db)).toBe(2);
    expect(await visible(b.db)).toBe(2);
  });

  it("nobody else reads or sends: other user, all personas incl. staff and parent", async () => {
    expect(await visible(c.db)).toBe(0);
    expect((await c.db.from("messages").insert({ conversation_id: conv, sender_id: c.id, body: "x" })).error?.code).toBe("42501");
    for (const p of PERSONAS) expect(await visible(await as(p)), p).toBe(0);
  });

  it("cannot send as someone else, empty, or with an image outside the conversation folder", async () => {
    expect((await a.db.from("messages").insert({ conversation_id: conv, sender_id: b.id, body: "x" })).error?.code).toBe("42501");
    expect((await send(a, "  ")).error).not.toBeNull();
    expect((await send(a, null, `other/${crypto.randomUUID()}.webp`)).error?.code).toBe("42501");
    expect((await send(a, null, `${conv}/${crypto.randomUUID()}.webp`)).error).toBeNull();
  });

  it("recipient sets read_at; the sender cannot", async () => {
    expect((await a.db.from("messages").update({ read_at: new Date().toISOString() }).eq("id", msg)).error?.code).toBe("42501");
    expect((await b.db.from("messages").update({ read_at: new Date().toISOString() }).eq("id", msg)).error).toBeNull();
  });

  it("sender deletes (body cleared); recipient cannot delete; body is not editable", async () => {
    expect((await b.db.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", msg)).error?.code).toBe("42501");
    expect((await a.db.from("messages").update({ body: "edit" }).eq("id", msg)).error?.code).toBe("42501");
    expect((await a.db.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", msg)).error).toBeNull();
    expect((await admin().from("messages").select("body, image_path").eq("id", msg).single()).data).toEqual({ body: null, image_path: null });
  });

  it("an unverified participant cannot send", async () => {
    await admin().from("verifications").update({ verified: false }).eq("user_id", a.id);
    expect((await send(a, "x")).error?.code).toBe("42501");
    await admin().from("verifications").update({ verified: true }).eq("user_id", a.id);
  });

  it("a block hides the messages from both and stops sending both ways", async () => {
    await block(b, a.id);
    expect(await visible(a.db)).toBe(0);
    expect(await visible(b.db)).toBe(0);
    expect((await send(a, "x")).error?.code).toBe("42501");
    expect((await send(b, "x")).error?.code).toBe("42501");
  });
});
