import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, sha256, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// parent_links table rules (spec data 7, AC-M5-05, AC-M5-10): readable by the teen, the
// linked parent and staff; hashes are never readable by clients; no direct writes.
teenFlagForFile();
let teen: FreshUser, parent: FreshUser, other: FreshUser, adult: FreshUser, fresh: FreshUser;
let link: string;

beforeAll(async () => {
  ({ teen, parent } = await approvedTeen("plme"));
  ({ teen: other } = await approvedTeen("plot"));
  adult = await socialUser("plad");
  fresh = await teenUser("plfr");
  link = (await admin().from("parent_links").select("id").eq("teen_id", teen.id).single()).data!.id;
});
afterAll(() => dropAll([teen, parent, other, adult, fresh]));

describe("parent_links select", () => {
  it("the teen, the parent and staff read the link", async () => {
    for (const db of [teen.db, parent.db, await as("moderator")]) {
      expect((await db.from("parent_links").select("id, status").eq("id", link)).data).toEqual([{ id: link, status: "approved" }]);
    }
  });

  it("another teen and an unrelated adult read nothing", async () => {
    expect((await other.db.from("parent_links").select("id").eq("id", link)).data).toEqual([]);
    expect((await adult.db.from("parent_links").select("id").eq("id", link)).data).toEqual([]);
  });

  it("token and email hashes are not selectable, even by the teen", async () => {
    await fresh.db.rpc("create_parent_link", { p_email_hash: sha256("p@example.test"), p_token_hash: sha256(randomUUID()) });
    expect((await fresh.db.from("parent_links").select("token_hash")).error?.code).toBe("42501");
    expect((await fresh.db.from("parent_links").select("parent_email_hash")).error?.code).toBe("42501");
    expect((await fresh.db.from("parent_links").select("id, status")).data).toHaveLength(1);
  });
});

describe("parent_links writes", () => {
  it("no client inserts, updates or deletes", async () => {
    const ins = await teen.db.from("parent_links").insert({ teen_id: teen.id, parent_id: adult.id, status: "approved" });
    expect(ins.error?.code).toBe("42501");
    expect((await parent.db.from("parent_links").update({ status: "revoked" }).eq("id", link)).error?.code).toBe("42501");
    expect((await teen.db.from("parent_links").delete().eq("id", link)).error?.code).toBe("42501");
  });

  it("an adult cannot create a link as a teen", async () => {
    const r = await adult.db.rpc("create_parent_link", { p_email_hash: sha256("x@example.test"), p_token_hash: sha256(randomUUID()) });
    expect(r.error?.message).toContain("not_allowed");
  });

  it("revoking the only approved link locks the teen again", async () => {
    expect((await parent.db.rpc("revoke_parent_link", { p_link: link })).error).toBeNull();
    const row = (await admin().from("parent_links").select("status, revoke_reason").eq("id", link).single()).data;
    expect(row).toEqual({ status: "revoked", revoke_reason: "parent" });
    expect((await admin().from("teen_profiles").select("approved_at").eq("user_id", teen.id).single()).data?.approved_at).toBeNull();
    expect((await adult.db.rpc("revoke_parent_link", { p_link: link })).error?.message).toContain("not_allowed");
  });
});
