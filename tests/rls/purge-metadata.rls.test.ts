import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

// purge_metadata() (spec 6.2, T-M6-02/06): old decided verification requests, audit rows
// older than 2 years and tombstone consents older than 1 year go; recent rows and consents
// of live accounts stay. Service role only.
let u: FreshUser;
const tomb = randomUUID();
const OLD = new Date(Date.now() - 800 * 86400_000).toISOString();
const ids: Record<string, string> = {};

beforeAll(async () => {
  u = await socialUser("purge", { verified: false });
  const ins = async (t: "verification_requests" | "admin_audit_log" | "consents", row: Record<string, unknown>) =>
    (await admin().from(t).insert(row as never).select("id").single()).data!.id as string;
  ids.oldReq = await ins("verification_requests", { user_id: u.id, status: "rejected", decided_at: OLD, reason_code: "blurry" });
  ids.newReq = await ins("verification_requests", { user_id: u.id, status: "rejected", decided_at: new Date().toISOString(), reason_code: "blurry" });
  ids.oldAudit = await ins("admin_audit_log", { action: "rls_purge", target_type: "test", created_at: OLD });
  ids.newAudit = await ins("admin_audit_log", { action: "rls_purge", target_type: "test" });
  ids.tombConsent = await ins("consents", { user_id: tomb, kind: "terms", version: CONSENT_VERSIONS.terms, granted_at: OLD });
  ids.liveConsent = await ins("consents", { user_id: u.id, kind: "privacy", version: CONSENT_VERSIONS.privacy, granted_at: OLD });
});
afterAll(() => dropAll([u]));

const exists = async (t: "verification_requests" | "admin_audit_log" | "consents", id: string) =>
  ((await admin().from(t).select("id").eq("id", id)).data ?? []).length === 1;

describe("purge_metadata", () => {
  it("deletes only expired metadata", async () => {
    const r = await admin().rpc("purge_metadata");
    expect(r.error).toBeNull();
    expect(await exists("verification_requests", ids.oldReq!)).toBe(false);
    expect(await exists("verification_requests", ids.newReq!)).toBe(true);
    expect(await exists("admin_audit_log", ids.oldAudit!)).toBe(false);
    expect(await exists("admin_audit_log", ids.newAudit!)).toBe(true);
    expect(await exists("consents", ids.tombConsent!)).toBe(false);
    expect(await exists("consents", ids.liveConsent!)).toBe(true);
  });

  it("clients cannot run it", async () => {
    expect((await u.db.rpc("purge_metadata")).error).not.toBeNull();
  });
});
