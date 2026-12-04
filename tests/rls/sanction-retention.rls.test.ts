import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";

// Orchestrator decisions 2 and 3 (AC-M1-20a): a sanctioned user cannot start or cancel a
// deletion; a ban can be applied to a deactivated account and blocks its session state;
// anonymize_user keeps upheld sanctions re-keyed to a tombstone uuid without PII.
const DAY_MS = 86_400_000;
let banned: FreshUser;
let suspended: FreshUser;
let tombIds: string[] = [];

const ban = (userId: string) =>
  admin().from("user_sanctions").insert({ user_id: userId, kind: "ban", reason_code: "impersonation", reason: "Хуурамч бүртгэл, нэр Бат" }).select("id").single();

beforeAll(async () => {
  banned = await freshUser("ban-del");
  suspended = await freshUser("susp-del");
});
afterAll(async () => {
  for (const u of [banned, suspended]) if (u) await dropUser(u.id);
  if (tombIds.length) await admin().from("user_sanctions").delete().in("user_id", tombIds);
});

describe("sanctions and account deletion", () => {
  it("my_session_state reports space, status and no sanction for a normal user", async () => {
    const { data } = await suspended.db.rpc("my_session_state");
    expect(data).toEqual({ space: "main", status: "active", role: "user", sanctioned: false });
  });

  it("a suspended user with an open session cannot request deletion", async () => {
    const ends = new Date(Date.now() + DAY_MS).toISOString();
    await admin().from("user_sanctions").insert({ user_id: suspended.id, kind: "suspend", reason: "x", ends_at: ends });
    const { error } = await suspended.db.rpc("request_account_deletion");
    expect(error?.code).toBe("42501");
    expect((await admin().from("profiles").select("status").eq("id", suspended.id).single()).data?.status).toBe("active");
    expect(((await suspended.db.rpc("my_session_state")).data as { sanctioned: boolean }).sanctioned).toBe(true);
  });

  it("an admin can ban a deactivated account; the ban blocks its state and its cancel", async () => {
    expect((await banned.db.rpc("request_account_deletion")).error).toBeNull();
    const res = await ban(banned.id);
    expect(res.error).toBeNull();
    const state = (await banned.db.rpc("my_session_state")).data;
    expect(state).toEqual({ space: "main", status: "deactivated", role: "user", sanctioned: true });
    expect((await banned.db.rpc("cancel_account_deletion")).error?.code).toBe("42501");
  });

  it("a live sanction needs a free-text reason", async () => {
    const res = await admin().from("user_sanctions").insert({ user_id: suspended.id, kind: "ban", reason: null });
    expect(res.error).not.toBeNull();
  });

  it("clients cannot call has_active_sanction directly", async () => {
    expect((await banned.db.rpc("has_active_sanction", { uid: banned.id })).error).not.toBeNull();
  });

  it("anonymize keeps the ban re-keyed to a tombstone uuid, its reason code, and drops the free text", async () => {
    const db = admin();
    const past = new Date(Date.now() - 31 * DAY_MS).toISOString();
    await db.from("account_deletion_requests").update({ requested_at: past }).eq("user_id", banned.id);
    const before = (await db.from("user_sanctions").select("id").eq("user_id", banned.id)).data ?? [];
    expect(before).toHaveLength(1);
    expect((await db.rpc("anonymize_user", { p_uid: banned.id })).error).toBeNull();

    expect((await db.from("user_sanctions").select("id").eq("user_id", banned.id)).data).toHaveLength(0);
    const kept = (await db.from("user_sanctions").select("*").eq("id", before[0]!.id).single()).data!;
    tombIds = [kept.user_id];
    expect(kept).toMatchObject({ kind: "ban", reason: null, reason_code: "impersonation", lifted_at: null });
    expect(kept.anonymized_at).not.toBeNull();
    expect(kept.user_id).not.toBe(banned.id);
    expect((await db.from("profiles").select("id").eq("id", kept.user_id)).data).toHaveLength(0);
    const audit = (await db.from("admin_audit_log").select("details").eq("action", "account_anonymized").eq("target_id", banned.id)).data;
    expect(audit).toEqual([{ details: { sanctions_kept: true } }]);
    expect((await db.auth.admin.deleteUser(banned.id)).error).toBeNull();
    expect((await db.from("user_sanctions").select("id").eq("id", before[0]!.id)).data).toHaveLength(1);
  });
});
