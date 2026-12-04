import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as, asAal1 } from "./harness/as";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";
import { ensureUser } from "./harness/users";
import { clearVerification, fakeHmac, submitRequest } from "./harness/verification";

// decide_verification + unlock_verification (spec data 10.5, AC-M1-34..38).
let a: FreshUser;
let b: FreshUser;
let modId = "";

const decide = async (actor: "moderator" | "admin" | "user_main", args: Record<string, unknown>) =>
  (await as(actor)).rpc("decide_verification", args as never);
const ver = async (uid: string) =>
  (await admin().from("verifications").select("*").eq("user_id", uid).maybeSingle()).data;

beforeAll(async () => {
  a = await freshUser("decide-a");
  b = await freshUser("decide-b");
  modId = (await ensureUser("moderator")).id;
});
afterAll(async () => {
  for (const u of [a, b]) if (u) { await clearVerification(u.id); await dropUser(u.id); }
  await clearVerification(modId);
});

describe("decide_verification", () => {
  it("non-staff and staff at aal1 cannot decide", async () => {
    const { rid } = await submitRequest(a.db, a.id);
    expect((await decide("user_main", { p_request: rid, p_decision: "reject", p_reason_code: "blurry" })).error?.code).toBe("42501");
    const aal1 = await (await asAal1("moderator")).rpc("decide_verification", { p_request: rid, p_decision: "reject", p_reason_code: "blurry" });
    expect(aal1.error?.code).toBe("42501");
  });

  it("reject needs a reason code (and a note for other), counts, and nulls the paths", async () => {
    const { data: r } = await admin().from("verification_requests").select("id").eq("user_id", a.id).eq("status", "pending").single();
    expect((await decide("moderator", { p_request: r!.id, p_decision: "reject" })).error?.code).toBe("22023");
    expect((await decide("moderator", { p_request: r!.id, p_decision: "reject", p_reason_code: "other" })).error?.code).toBe("22023");
    const res = await decide("moderator", { p_request: r!.id, p_decision: "reject", p_reason_code: "other", p_reason_note: "Зураг харагдахгүй" });
    expect(res.data).toMatchObject({ result: "rejected", locked: false });
    const row = (await admin().from("verification_requests").select("*").eq("id", r!.id).single()).data!;
    expect(row).toMatchObject({ status: "rejected", front_path: null, selfie_path: null, reason_code: "other" });
    expect(await ver(a.id)).toMatchObject({ verified: false, rejection_count: 1, locked: false });
  });

  it("the third rejection locks; a locked user cannot open a new request; admin unlocks", async () => {
    for (const n of [2, 3]) {
      const { rid } = await submitRequest(a.db, a.id, false);
      const res = await decide("moderator", { p_request: rid, p_decision: "reject", p_reason_code: "blurry" });
      expect(res.data).toMatchObject({ result: "rejected", locked: n === 3 });
    }
    expect(await ver(a.id)).toMatchObject({ rejection_count: 3, locked: true });
    expect((await a.db.from("verification_requests").insert({ user_id: a.id })).error).not.toBeNull();
    expect((await (await as("moderator")).rpc("unlock_verification", { p_user: a.id, p_reason: "Шалгасан" })).error?.code).toBe("42501");
    expect((await (await as("admin")).rpc("unlock_verification", { p_user: a.id, p_reason: "" })).error?.code).toBe("22023");
    expect((await (await as("admin")).rpc("unlock_verification", { p_user: a.id, p_reason: "Утсаар шалгасан" })).error).toBeNull();
    expect(await ver(a.id)).toMatchObject({ rejection_count: 0, locked: false });
    const audit = await admin().from("admin_audit_log").select("id").eq("action", "verification_unlock").eq("target_id", a.id);
    expect(audit.data).toHaveLength(1);
  });

  it("approve stores the HMAC and the verified state, and writes an audit row", async () => {
    const { rid } = await submitRequest(a.db, a.id, false);
    const hmac = fakeHmac();
    expect((await decide("moderator", { p_request: rid, p_decision: "approve" })).error?.code).toBe("22023");
    const res = await decide("admin", { p_request: rid, p_decision: "approve", p_hmac: hmac });
    expect(res.data).toMatchObject({ result: "approved", user_id: a.id });
    expect(await ver(a.id)).toMatchObject({ verified: true, method: "manual_id" });
    expect((await admin().from("id_hashes").select("user_id").eq("user_id", a.id)).data).toHaveLength(1);
    expect((await admin().from("verified_public").select("user_id").eq("user_id", a.id)).data).toHaveLength(1);
    expect((await admin().from("admin_audit_log").select("id").eq("action", "verification_approve").eq("target_id", rid)).data).toHaveLength(1);
    expect((await decide("admin", { p_request: rid, p_decision: "approve", p_hmac: hmac })).error?.code).toBe("P0002");

    const other = await submitRequest(b.db, b.id);
    const dup = await decide("moderator", { p_request: other.rid, p_decision: "approve", p_hmac: hmac });
    expect(dup.data).toMatchObject({ result: "duplicate" });
    const row = (await admin().from("verification_requests").select("status, flagged_duplicate").eq("id", other.rid).single()).data;
    expect(row).toEqual({ status: "pending", flagged_duplicate: true });
    expect((await ver(b.id))?.verified ?? false).toBe(false);
  });

  it("a reviewer cannot decide their own request", async () => {
    await clearVerification(modId);
    const mod = await as("moderator");
    const { rid } = await submitRequest(mod, modId);
    const res = await mod.rpc("decide_verification", { p_request: rid, p_decision: "approve", p_hmac: fakeHmac() });
    expect(res.error?.code).toBe("42501");
  });
});
