import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, follow, socialUser, socialUsers } from "./harness/social";
import { ensureUser, PERSONAS } from "./harness/users";

// open_conversation and conversations RLS (AC-M2-22, AC-M2-24, AC-M2-26).
let a: FreshUser, b: FreshUser, minor: FreshUser, blocked: FreshUser, unverified: FreshUser;
let conv: string;
const open = (u: FreshUser, other: string) => u.db.rpc("open_conversation", { p_other: other });

beforeAll(async () => {
  [a, b, blocked] = await socialUsers("oa", "ob", "ox");
  minor = await socialUser("om", { birthdate: "2009-06-01" });
  unverified = await socialUser("ou", { verified: false });
  await block(blocked, a.id);
});
afterAll(() => dropAll([a, b, minor, blocked, unverified]));

describe("open_conversation", () => {
  it("two verified adults open one conversation; reopening returns the same id", async () => {
    const first = await open(a, b.id);
    expect(first.error).toBeNull();
    conv = first.data as string;
    expect((await open(b, a.id)).data).toBe(conv);
  });

  it("rejects unverified users on either side", async () => {
    expect((await open(unverified, a.id)).error?.message).toMatch(/not_verified/);
    expect((await open(a, unverified.id)).error?.message).toMatch(/not_verified/);
  });

  it("rejects teens and self", async () => {
    const teen = await ensureUser("teen");
    expect((await open(a, teen.id)).error?.message).toMatch(/not_allowed/);
    expect((await (await as("teen")).rpc("open_conversation", { p_other: a.id })).error?.message).toMatch(/not_allowed/);
    expect((await open(a, a.id)).error?.message).toMatch(/not_allowed/);
  });

  it("rejects a blocked pair in both directions", async () => {
    expect((await open(a, blocked.id)).error?.message).toMatch(/blocked/);
    expect((await open(blocked, a.id)).error?.message).toMatch(/blocked/);
  });

  it("a 16-17 year old needs a follow in either direction", async () => {
    expect((await open(a, minor.id)).error?.message).toMatch(/age_rule/);
    expect((await open(minor, a.id)).error?.message).toMatch(/age_rule/);
    await follow(minor, a.id);
    expect((await open(a, minor.id)).error).toBeNull();
  });
});

describe("conversations select", () => {
  it("participants see the row; no persona (incl. staff, parent) and no other user does", async () => {
    expect((await a.db.from("conversations").select("id").eq("id", conv)).data).toHaveLength(1);
    expect((await b.db.from("conversations").select("id").eq("id", conv)).data).toHaveLength(1);
    expect((await unverified.db.from("conversations").select("id").eq("id", conv)).data).toEqual([]);
    for (const p of PERSONAS) {
      expect((await (await as(p)).from("conversations").select("id").eq("id", conv)).data, p).toEqual([]);
    }
    expect((await (await as("anon")).from("conversations").select("id")).error?.code).toBe("42501");
  });

  it("direct insert is not granted", async () => {
    const [lo, hi] = [a.id, unverified.id].sort();
    const { error } = await a.db.from("conversations").insert({ user_lo: lo!, user_hi: hi!, created_by: a.id });
    expect(error?.code).toBe("42501");
  });
});
