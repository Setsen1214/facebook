// Staff personas sign in at AAL2 (orchestrator decision 1: the DB requires aal2 for staff).
// Each run deletes the persona's old factors (their secrets are unknown), enrolls a fresh
// TOTP factor and verifies it, so the session is upgraded to aal2.
import type { SupabaseClient } from "@supabase/supabase-js";
import { totp } from "../../e2e/helpers/totp";
import { admin } from "./admin";

/** Upgrades the signed-in client's session to aal2 and returns the new access token. */
export async function upgradeToAal2(client: SupabaseClient, userId: string): Promise<string> {
  const { data: list } = await admin().auth.admin.mfa.listFactors({ userId });
  for (const f of list?.factors ?? []) {
    await admin().auth.admin.mfa.deleteFactor({ id: f.id, userId });
  }
  const enrolled = await client.auth.mfa.enroll({ factorType: "totp" });
  if (enrolled.error || !enrolled.data) throw new Error(`mfa enroll failed: ${enrolled.error?.message}`);
  const secret = enrolled.data.totp.secret;
  const verified = await client.auth.mfa.challengeAndVerify({
    factorId: enrolled.data.id,
    code: totp(secret),
  });
  if (verified.error || !verified.data) throw new Error(`mfa verify failed: ${verified.error?.message}`);
  return verified.data.access_token;
}
