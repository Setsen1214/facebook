import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { dropUser, type FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { bareTeen, linkApproved, parentUser, sha256, teenUser, TEEN_BIRTHDATE } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

// AC-M5-05..07: invite by email hash, one-time 7-day token, parent verified and 18+ with
// the invited email, guardian consent and attestation, max 5 teens per parent, 2 parents
// per teen.
teenFlagForFile();
let teen: FreshUser, parent: FreshUser, unverified: FreshUser, minor: FreshUser, full: FreshUser;
const dropMe: string[] = [];
// Open invites count toward the 2-parent limit, so earlier test invites are closed first.
const invite = async (t: FreshUser, email: string, keepOpen = false) => {
  if (!keepOpen) await admin().from("parent_links").update({ status: "expired" }).eq("teen_id", t.id).eq("status", "invited");
  const token = randomUUID();
  const r = await t.db.rpc("create_parent_link", { p_email_hash: sha256(email), p_token_hash: sha256(token) });
  if (r.error) throw new Error(r.error.message);
  return sha256(token);
};
const respond = (u: FreshUser, token: string, accept = true, attest = true) =>
  u.db.rpc("respond_parent_link", { p_token_hash: token, p_accept: accept, p_attest: attest, p_consent_version: CONSENT_VERSIONS.guardian });

beforeAll(async () => {
  teen = await teenUser("pfme");
  parent = await parentUser("pfpa");
  unverified = await socialUser("pfun", { verified: false });
  minor = await socialUser("pfmi", { birthdate: "2009-06-01" });
  full = await parentUser("pffu");
});
afterAll(async () => {
  await dropAll([teen, parent, unverified, minor, full]);
  for (const id of dropMe) await dropUser(id);
});

describe("respond_parent_link", () => {
  it("refuses unverified, under-18 and other-email accounts", async () => {
    expect((await respond(unverified, await invite(teen, unverified.email))).error?.message).toContain("not_verified");
    expect((await respond(minor, await invite(teen, minor.email))).error?.message).toContain("under_18");
    expect((await respond(full, await invite(teen, "someone@example.test"))).error?.message).toContain("email_mismatch");
  });

  it("refuses expired tokens and acceptance without attestation", async () => {
    const token = await invite(teen, parent.email);
    expect((await respond(parent, token, true, false)).error?.message).toContain("attestation_required");
    await admin().from("parent_links").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("token_hash", token);
    expect((await respond(parent, token)).error?.message).toContain("expired");
  });

  it("the preview shows what is attested; accepting approves once and logs guardian consent", async () => {
    const token = await invite(teen, parent.email);
    const preview = (await parent.db.rpc("parent_link_preview", { p_token_hash: token })).data as Record<string, unknown>;
    expect(preview).toMatchObject({ birthdate: TEEN_BIRTHDATE });
    expect((await full.db.rpc("parent_link_preview", { p_token_hash: token })).error?.message).toContain("email_mismatch");
    expect((await respond(parent, token)).error).toBeNull();
    expect((await respond(parent, token)).error?.message).toContain("invalid_token");
    const link = (await admin().from("parent_links").select("status, birthdate_attested, token_hash, parent_email_hash")
      .eq("teen_id", teen.id).eq("parent_id", parent.id).single()).data;
    expect(link).toEqual({ status: "approved", birthdate_attested: true, token_hash: null, parent_email_hash: null });
    expect((await admin().from("teen_profiles").select("approved_at").eq("user_id", teen.id).single()).data?.approved_at).not.toBeNull();
    expect((await admin().from("consents").select("kind").eq("user_id", parent.id).eq("kind", "guardian")).data).toHaveLength(1);
  });

  it("a declined invite cannot be used again", async () => {
    const t2 = await teenUser("pfde");
    const token = await invite(t2, parent.email);
    expect((await respond(parent, token, false)).error).toBeNull();
    expect((await respond(parent, token)).error?.message).toContain("invalid_token");
    await dropAll([t2]);
  });

  it("a parent links at most 5 teens", async () => {
    for (let i = 0; i < 5; i++) {
      const id = await bareTeen(`pf5${i}`);
      dropMe.push(id);
      await linkApproved(id, full.id);
    }
    const t6 = await teenUser("pf6");
    expect((await respond(full, await invite(t6, full.email))).error?.message).toContain("parent_limit");
    await dropAll([t6]);
  });

  it("a teen links at most 2 parents (third invite and third approval refused)", async () => {
    const t = await teenUser("pf2p");
    const p2 = await parentUser("pfp2");
    const p3 = await parentUser("pfp3");
    await linkApproved(t.id, p2.id);
    const token = await invite(t, p3.email);
    const p4 = await parentUser("pfp4");
    await linkApproved(t.id, p4.id);
    expect((await respond(p3, token)).error?.message).toContain("teen_limit");
    await expect(invite(t, "fifth@example.test", true)).rejects.toThrow("teen_limit");
    await dropAll([t, p2, p3, p4]);
  });
});
