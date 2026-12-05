import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { submitScam } from "./harness/market";
import { dropAll, socialUser, socialUsers } from "./harness/social";
import { dropScamData } from "./harness/scam-cleanup";

// scam_reports RLS (AC-M3-09, AC-M3-10, AC-M3-11, AC-M3-14, AC-M3-17).
let reporter: FreshUser, other: FreshUser, accused: FreshUser, unverified: FreshUser;
let handle: string;
const phone = randomBytes(32).toString("hex");
const decide = async (id: string, d: "uphold" | "dismiss", reason = "Шалгасан") =>
  (await as("moderator")).rpc("decide_scam_report", { p_id: id, p_decision: d, p_reason: reason });

beforeAll(async () => {
  [reporter, other, accused] = await socialUsers("sr", "so", "sa");
  unverified = await socialUser("su", { verified: false });
  handle = (await admin().from("profiles").select("handle").eq("id", accused.id).single()).data!.handle as string;
});
afterAll(async () => {
  await dropScamData([reporter, other, accused, unverified]);
  await dropAll([reporter, other, accused, unverified]);
});

describe("submit_scam_report", () => {
  it("needs a verified reporter and 1-5 own evidence files", async () => {
    await expect(submitScam(unverified)).rejects.toThrow(/row-level security/);
    expect((await submitScam(unverified, { files: 0 })).error?.message).toMatch(/not_verified/);
    expect((await submitScam(reporter, { files: 0 })).error?.message).toMatch(/evidence required/);
    expect((await submitScam(reporter, { files: 6 })).error?.message).toMatch(/evidence required/);
    expect((await submitScam(reporter, { files: 2 })).error).toBeNull();
  });

  it("links a username to the profile, records consent, and rejects self-reports", async () => {
    const r = await submitScam(reporter, { handle });
    const row = (await admin().from("scam_reports").select("subject_profile_id").eq("id", r.data!).single()).data!;
    expect(row.subject_profile_id).toBe(accused.id);
    const c = await admin().from("consents").select("kind").eq("user_id", reporter.id).eq("kind", "scam_report");
    expect(c.data!.length).toBeGreaterThan(0);
    expect((await submitScam(accused, { handle })).error?.message).toMatch(/not_allowed/);
  });

  it("stores a phone only as 32 HMAC bytes", async () => {
    const r = await submitScam(reporter, { kind: "phone", phoneHex: phone });
    expect(r.error).toBeNull();
    const row = (await admin().from("scam_reports").select("subject_phone_hmac, subject_username").eq("id", r.data!).single()).data!;
    expect(String(row.subject_phone_hmac)).toBe(`\\x${phone}`);
    expect(row.subject_username).toBeNull();
  });

  it("clients cannot insert directly or read the phone column", async () => {
    const row = { reporter_id: reporter.id, subject_kind: "username", subject_username: "x", scam_type: "other", description: "x".repeat(30) };
    expect((await reporter.db.from("scam_reports").insert(row)).error?.code).toBe("42501");
    expect((await reporter.db.from("scam_reports").select("subject_phone_hmac")).error?.code).toBe("42501");
  });
});

describe("reading and deciding", () => {
  it("the reporter reads own reports only; anon and others read none", async () => {
    const id = (await submitScam(reporter, { handle })).data!;
    expect((await reporter.db.from("scam_reports").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await other.db.from("scam_reports").select("id").eq("id", id)).data).toEqual([]);
    expect((await accused.db.from("scam_reports").select("id").eq("id", id)).data).toEqual([]);
    expect((await (await as("anon")).from("scam_reports").select("id").eq("id", id)).data ?? []).toEqual([]);
    expect((await (await as("anon")).from("scam_evidence").select("id")).data ?? []).toEqual([]);
  });

  it("staff decide with a reason, write audit, notify; a user cannot decide", async () => {
    const id = (await submitScam(reporter, { handle })).data!;
    expect((await reporter.db.rpc("decide_scam_report", { p_id: id, p_decision: "uphold", p_reason: "x" })).error?.code).toBe("42501");
    expect((await decide(id, "uphold", " ")).error).not.toBeNull();
    expect((await decide(id, "uphold")).error).toBeNull();
    expect((await decide(id, "dismiss")).error?.message).toMatch(/not open/);
    const audit = await admin().from("admin_audit_log").select("action").eq("target_id", id);
    expect(audit.data?.map((a) => a.action)).toContain("decide_scam_report");
    const n = await admin().from("notifications").select("user_id, type").eq("target_id", id);
    expect(n.data).toEqual(expect.arrayContaining([
      expect.objectContaining({ user_id: accused.id, type: "system" }),
      expect.objectContaining({ user_id: reporter.id, type: "report_outcome" }),
    ]));
  });

  it("scam_public and scam_check show upheld only, without reporter or phone", async () => {
    const up = (await submitScam(reporter, { kind: "phone", phoneHex: phone })).data!;
    const open = (await submitScam(reporter, { handle })).data!;
    const gone = (await submitScam(reporter, { handle })).data!;
    await decide(up, "uphold");
    await decide(gone, "dismiss");
    const anon = await as("anon");
    const pub = (await anon.from("scam_public").select("*").in("id", [up, open, gone])).data!;
    expect(pub.map((r) => r.id)).toEqual([up]);
    expect(Object.keys(pub[0]!)).not.toEqual(expect.arrayContaining(["reporter_id"]));
    expect(JSON.stringify(pub)).not.toContain(phone);
    const byPhone = (await anon.rpc("scam_check", { p_phone_hmac: `\\x${phone}` })).data!;
    expect(byPhone.map((r) => r.id)).toContain(up);
    const byHandle = (await anon.rpc("scam_check", { p_handle: handle.toUpperCase() })).data!;
    expect(byHandle.map((r) => r.id)).not.toContain(open);
    expect(byHandle.map((r) => r.id)).not.toContain(gone);
  });
});
