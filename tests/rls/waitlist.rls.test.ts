import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, freshUser } from "./harness/fresh";

// waitlist_entries RLS (spec data 3, AC-M1-23, AC-X-01) and deletion by anonymize v3.
const email = `wl.${randomUUID().slice(0, 8)}@example.test`;
afterAll(async () => {
  await admin().from("waitlist_entries").delete().eq("email", email);
});

describe("waitlist_entries", () => {
  it("the service role inserts; the email is unique case-insensitively", async () => {
    expect((await admin().from("waitlist_entries").insert({ email, consent_version: "v1" })).error).toBeNull();
    expect((await admin().from("waitlist_entries").insert({ email: email.toUpperCase(), consent_version: "v1" })).error?.code).toBe("23505");
  });

  for (const actor of ["anon", "user_main", "moderator"] as const) {
    it(`${actor} cannot insert or read entries`, async () => {
      const db = await as(actor);
      expect((await db.from("waitlist_entries").insert({ email: `x.${actor}@example.test`, consent_version: "v1" })).error).not.toBeNull();
      const read = await db.from("waitlist_entries").select("email").eq("email", email);
      expect(read.error?.code === "42501" || read.data?.length === 0).toBe(true);
    });
  }

  it("admins read entries and cannot update them", async () => {
    const db = await as("admin");
    expect((await db.from("waitlist_entries").select("email").eq("email", email)).data).toEqual([{ email }]);
    expect((await db.from("waitlist_entries").update({ ref_source: "hack" }).eq("email", email)).error?.code).toBe("42501");
  });

  it("anonymize_user deletes the user's entry by email", async () => {
    const user = await freshUser("wl-anon");
    await admin().from("waitlist_entries").insert({ email: user.email, consent_version: "v1" });
    await user.db.rpc("request_account_deletion");
    expect((await admin().rpc("anonymize_user", { p_uid: user.id })).error).toBeNull();
    expect((await admin().from("waitlist_entries").select("id").eq("email", user.email)).data).toHaveLength(0);
    await dropUser(user.id);
  });
});
