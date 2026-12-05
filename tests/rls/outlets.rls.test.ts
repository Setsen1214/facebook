import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { applyAs, approvedOutlet } from "./harness/news";
import { dropOwnedFiles } from "./harness/scam-cleanup";
import { dropAll, ids, socialUser, socialUsers } from "./harness/social";

// outlets RLS (AC-M4-01, AC-M4-02, AC-M4-11, AC-X-01).
let applicant: FreshUser, other: FreshUser, owner: FreshUser, unverified: FreshUser;

beforeAll(async () => {
  [applicant, other, owner] = await socialUsers("oa", "oo", "ow");
  unverified = await socialUser("ou", { verified: false });
});
afterAll(async () => {
  await dropOwnedFiles("outlet-docs", [applicant, other, owner, unverified]);
  await dropAll([applicant, other, owner, unverified]);
});

describe("outlets", () => {
  it("only a verified user applies, with consent and an own certificate; one pending at a time", async () => {
    await expect(applyAs(unverified)).rejects.toThrow(/row-level security|cert upload failed/);
    expect((await applyAs(unverified, { upload: false })).error?.message).toMatch(/not_verified/);
    expect((await applyAs(applicant, { upload: false })).error?.message).toMatch(/certificate required/);
    const first = await applyAs(applicant);
    expect(first.error).toBeNull();
    expect((await applyAs(applicant)).error?.code).toBe("23505");
    const consent = await admin().from("consents").select("kind").eq("user_id", applicant.id).eq("kind", "outlet_application");
    expect(consent.data).toHaveLength(1);
  });

  it("clients cannot insert or update outlets directly", async () => {
    const row = { name: "Шууд", slug: `direct-${other.id.slice(0, 8)}`, description: "Шууд оруулах оролдлого байна.", applicant_id: other.id };
    expect((await other.db.from("outlets").insert(row)).error?.code).toBe("42501");
    const id = await approvedOutlet(owner);
    expect((await owner.db.from("outlets").update({ status: "approved" }).eq("id", id)).error?.code).toBe("42501");
  });

  it("approved outlets are readable by users; pending only by the applicant and staff; never anon", async () => {
    const pending = (await applyAs(other)).id;
    const approved = await approvedOutlet(owner);
    expect(ids((await applicant.db.from("outlets").select("id").in("id", [pending, approved])).data)).toEqual([approved]);
    expect(ids((await other.db.from("outlets").select("id").eq("id", pending)).data)).toEqual([pending]);
    expect(ids((await (await as("moderator")).from("outlets").select("id").eq("id", pending)).data)).toEqual([pending]);
    expect((await (await as("anon")).from("outlets").select("id").eq("id", approved)).data ?? []).toEqual([]);
    expect((await other.db.from("outlets").select("cert_path").eq("id", pending)).error?.code).toBe("42501");
  });

  it("staff decide with audit; reject and suspend need a reason; the owner membership is created", async () => {
    const mod = await as("moderator");
    const pending = (await admin().from("outlets").select("id").eq("applicant_id", applicant.id).eq("status", "pending").single()).data!.id;
    expect((await applicant.db.rpc("decide_outlet", { p_id: pending, p_decision: "approve", p_reason: "" })).error?.code).toBe("42501");
    expect((await mod.rpc("decide_outlet", { p_id: pending, p_decision: "reject", p_reason: " " })).error?.code).toBe("22023");
    expect((await mod.rpc("decide_outlet", { p_id: pending, p_decision: "approve", p_reason: "" })).error).toBeNull();
    const row = (await admin().from("outlets").select("status, cert_path").eq("id", pending).single()).data!;
    expect(row).toEqual({ status: "approved", cert_path: null });
    const member = await admin().from("outlet_members").select("role").eq("outlet_id", pending).eq("user_id", applicant.id).single();
    expect(member.data?.role).toBe("owner");
    const audit = await admin().from("admin_audit_log").select("id").eq("action", "decide_outlet").eq("target_id", pending);
    expect(audit.data).toHaveLength(1);
    expect((await mod.rpc("decide_outlet", { p_id: pending, p_decision: "approve", p_reason: "" })).error?.code).toBe("P0002");
    expect((await mod.rpc("decide_outlet", { p_id: pending, p_decision: "suspend", p_reason: "" })).error?.code).toBe("22023");
    expect((await mod.rpc("decide_outlet", { p_id: pending, p_decision: "suspend", p_reason: "Дүрэм зөрчсөн" })).error).toBeNull();
  });

  it("the cert view is audited and staff only", async () => {
    const { id } = await applyAs(owner);
    expect((await owner.db.rpc("open_outlet_cert", { p_id: id })).error?.code).toBe("42501");
    const path = (await (await as("moderator")).rpc("open_outlet_cert", { p_id: id })).data;
    expect(path).toMatch(new RegExp(`^${id}/`));
    expect((await admin().from("admin_audit_log").select("id").eq("action", "view_outlet_cert").eq("target_id", id)).data).toHaveLength(1);
  });
});
