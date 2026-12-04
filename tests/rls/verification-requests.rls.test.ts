import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, sql } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";
import { clearVerification, fakeHmac, giveConsent, openDraft, submitRequest } from "./harness/verification";

// verification_requests (spec data 3, AC-M1-30, AC-M1-32, AC-M1-41).
let owner: FreshUser;
let other: FreshUser;

beforeAll(async () => {
  owner = await freshUser("vreq-owner");
  other = await freshUser("vreq-other");
});
afterAll(async () => {
  for (const u of [owner, other]) if (u) { await clearVerification(u.id); await dropUser(u.id); }
});

describe("verification_requests", () => {
  it("a draft needs the id_verification consent", async () => {
    expect((await owner.db.from("verification_requests").insert({ user_id: owner.id })).error).not.toBeNull();
    await giveConsent(owner.db, owner.id);
  });

  it("one pending request per user (AC-M1-32); not for someone else", async () => {
    await openDraft(owner.db, owner.id);
    expect((await owner.db.from("verification_requests").insert({ user_id: owner.id })).error).not.toBeNull();
    await giveConsent(other.db, other.id);
    expect((await other.db.from("verification_requests").insert({ user_id: owner.id })).error).not.toBeNull();
  });

  it("the owner reads status but not paths; others read nothing; nobody updates", async () => {
    expect((await owner.db.from("verification_requests").select("id, status")).data).toHaveLength(1);
    expect((await owner.db.from("verification_requests").select("front_path")).error).not.toBeNull();
    expect((await other.db.from("verification_requests").select("id").eq("user_id", owner.id)).data).toHaveLength(0);
    const upd = await owner.db.from("verification_requests").update({ status: "approved" }).eq("user_id", owner.id).select("id");
    expect(upd.error !== null || (upd.data ?? []).length === 0).toBe(true);
    expect((await (await as("moderator")).from("verification_requests").select("id").eq("user_id", owner.id)).data).toHaveLength(1);
  });

  it("submit checks ownership, the folder and that the objects exist", async () => {
    const { data: r } = await owner.db.from("verification_requests").select("id").single();
    const bad = await other.db.rpc("submit_verification", { p_request: r!.id, p_front: "x", p_selfie: "y" });
    expect(bad.error?.code).toBe("P0002");
    const missing = await owner.db.rpc("submit_verification", {
      p_request: r!.id, p_front: `${owner.id}/${r!.id}/front-00000000.png`, p_selfie: `${owner.id}/${r!.id}/selfie-00000000.png`,
    });
    expect(missing.error?.code).toBe("22023");
  });

  it("no image path remains after a decision (AC-M1-41)", async () => {
    await clearVerification(owner.id);
    const { rid } = await submitRequest(owner.db, owner.id, false);
    await (await as("moderator")).rpc("decide_verification", { p_request: rid, p_decision: "approve", p_hmac: fakeHmac() });
    const left = await sql<{ n: number }>(
      "select count(*)::int as n from public.verification_requests where status <> 'pending' and (front_path is not null or selfie_path is not null)",
    );
    expect(left[0]!.n).toBe(0);
    expect((await admin().from("verification_requests").select("status").eq("id", rid).single()).data?.status).toBe("approved");
  });
});
