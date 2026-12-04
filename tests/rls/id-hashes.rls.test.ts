import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";
import { clearVerification, fakeHmac, submitRequest } from "./harness/verification";

// id_hashes (spec data 3, AC-M1-37, AC-X-01) and orchestrator decision 4: anonymize_user
// keeps the HMAC of a banned user re-keyed to the tombstone, so the same register number
// is still detected as a duplicate after that user's deletion.
const DAY_MS = 86_400_000;
let banned: FreshUser;
let next: FreshUser;
let plain: FreshUser;
const tombs: string[] = [];

beforeAll(async () => {
  banned = await freshUser("idh-banned");
  next = await freshUser("idh-next");
  plain = await freshUser("idh-plain");
});
afterAll(async () => {
  for (const u of [banned, next, plain]) if (u) { await clearVerification(u.id); await dropUser(u.id); }
  if (tombs.length) {
    await admin().from("id_hashes").delete().in("user_id", tombs);
    await admin().from("user_sanctions").delete().in("user_id", tombs);
  }
});

async function approve(u: FreshUser, hmac: string) {
  const { rid } = await submitRequest(u.db, u.id);
  return (await as("moderator")).rpc("decide_verification", { p_request: rid, p_decision: "approve", p_hmac: hmac });
}

/** Opens a deletion request (optionally bans the deactivated account), backdates it, anonymizes. */
async function anonymize(u: FreshUser, ban: boolean) {
  expect((await u.db.rpc("request_account_deletion")).error).toBeNull();
  if (ban) {
    const res = await admin().from("user_sanctions").insert({ user_id: u.id, kind: "ban", reason: "Залилан", reason_code: "scam" });
    expect(res.error).toBeNull();
  }
  const past = new Date(Date.now() - 31 * DAY_MS).toISOString();
  await admin().from("account_deletion_requests").update({ requested_at: past }).eq("user_id", u.id);
  expect((await admin().rpc("anonymize_user", { p_uid: u.id })).error).toBeNull();
}

describe("id_hashes", () => {
  it("no client role can read or write it", async () => {
    for (const actor of ["anon", "user_main", "moderator", "admin"] as const) {
      const db = await as(actor);
      expect((await db.from("id_hashes").select("user_id")).error).not.toBeNull();
      expect((await db.from("id_hashes").insert({ hmac: fakeHmac(), user_id: plain.id })).error).not.toBeNull();
    }
  });

  it("a banned user's HMAC survives deletion and flags the same ID number later", async () => {
    const hmac = fakeHmac();
    expect((await approve(banned, hmac)).data).toMatchObject({ result: "approved" });
    await anonymize(banned, true);
    expect((await admin().from("id_hashes").select("id").eq("user_id", banned.id)).data).toHaveLength(0);
    const kept = (await admin().from("user_sanctions").select("user_id").eq("reason_code", "scam").is("reason", null)).data ?? [];
    const tomb = kept.map((k) => k.user_id);
    tombs.push(...tomb);
    expect((await admin().from("id_hashes").select("user_id").in("user_id", tomb)).data).toHaveLength(1);
    expect((await admin().from("verifications").select("user_id").eq("user_id", banned.id)).data).toHaveLength(0);

    const res = await approve(next, hmac);
    expect(res.data).toMatchObject({ result: "duplicate" });
    const audit = await admin().from("admin_audit_log").select("details").eq("action", "verification_duplicate")
      .order("created_at", { ascending: false }).limit(1).single();
    expect(audit.data?.details).toEqual({ holder_is_tombstone: true });
  });

  it("without a kept sanction the HMAC is deleted, so the number is free again", async () => {
    const hmac = fakeHmac();
    expect((await approve(plain, hmac)).data).toMatchObject({ result: "approved" });
    await anonymize(plain, false);
    const other = await freshUser("idh-reuse");
    try {
      expect((await approve(other, hmac)).data).toMatchObject({ result: "approved" });
    } finally {
      await clearVerification(other.id);
      await dropUser(other.id);
    }
  });
});
