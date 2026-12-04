import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";

// anonymize_user v1 (AC-M1-20, R14, AC-X-01): PII rows gone, tombstone profile,
// consent proof and audit rows kept without PII, auth user deletable afterwards.
let user: FreshUser;
let consentIds: string[] = [];

beforeAll(async () => {
  user = await freshUser("anon");
  const db = admin();
  consentIds = ((await db.from("consents").select("id").eq("user_id", user.id)).data ?? []).map((r) => r.id);
  await user.db.rpc("touch_activity");
  await user.db.rpc("request_account_deletion");
  // A lifted sanction is not upheld: it is deleted, not kept (sanction-retention test covers kept rows).
  await db.from("user_sanctions").insert({ user_id: user.id, kind: "suspend", reason: "test", lifted_at: new Date().toISOString() });
  const past = new Date(Date.now() - 31 * 86_400_000).toISOString();
  await db.from("account_deletion_requests").update({ requested_at: past }).eq("user_id", user.id);
});
afterAll(async () => {
  if (user) await dropUser(user.id);
  if (consentIds.length) await admin().from("consents").delete().in("id", consentIds);
});

describe("anonymize_user", () => {
  it("lists the request as due after 30 days", async () => {
    const { data } = await admin().rpc("due_account_deletions", { p_limit: 500 });
    expect(data).toContain(user.id);
  });

  it("anonymizes, then the auth user can be deleted while the tombstone stays", async () => {
    const db = admin();
    expect((await db.rpc("anonymize_user", { p_uid: user.id })).error).toBeNull();
    for (const [table, col] of [["profile_private", "user_id"], ["user_roles", "user_id"], ["user_sanctions", "user_id"], ["user_activity_days", "user_id"], ["consents", "user_id"]] as const) {
      const { count } = await db.from(table).select("*", { count: "exact", head: true }).eq(col, user.id);
      expect(count, table).toBe(0);
    }
    const profile = (await db.from("profiles").select("*").eq("id", user.id).single()).data!;
    expect(profile).toMatchObject({ status: "deleted", bio: null, city: null, avatar_path: null, display_name: "Устгагдсан хэрэглэгч" });
    expect(profile.handle).toMatch(/^deleted-[0-9a-f]{12}$/);
    expect(profile.deleted_at).not.toBeNull();
    expect((await db.from("account_deletion_requests").select("anonymized_at").eq("user_id", user.id).single()).data?.anonymized_at).not.toBeNull();

    const kept = (await db.from("consents").select("id, user_id, kind, version").in("id", consentIds)).data ?? [];
    expect(kept).toHaveLength(consentIds.length);
    expect(new Set(kept.map((c) => c.user_id)).size).toBe(1);
    expect(kept[0]!.user_id).not.toBe(user.id);

    const audit = (await db.from("admin_audit_log").select("action, target_id, details").eq("target_id", user.id)).data ?? [];
    expect(audit).toContainEqual({ action: "account_anonymized", target_id: user.id, details: { sanctions_kept: false } });

    expect((await db.auth.admin.deleteUser(user.id)).error).toBeNull();
    expect((await db.from("profiles").select("status").eq("id", user.id).single()).data?.status).toBe("deleted");
  });

  it("refuses a user without an open request and is not listed again", async () => {
    expect((await admin().rpc("anonymize_user", { p_uid: user.id })).error?.code).toBe("P0002");
    expect((await admin().rpc("due_account_deletions", { p_limit: 500 })).data).not.toContain(user.id);
  });
});
