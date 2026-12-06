import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin, authIdByEmail, stack } from "./harness/admin";
import { CONSENTS } from "./harness/users";

// Review fix H1: a direct GoTrue signup (no app form) needs all three signup consents and
// a password of 8+ characters (supabase/config.jsonc). Review N1: GoTrue has no character-class
// rule, so Cyrillic-only passwords work; the letter + digit rule lives in the app forms.
const email = () => `rls.consent.${randomUUID().slice(0, 8)}@example.test`;
const GOOD = "Consent-local-pass-1";
const created: string[] = [];

async function signup(mail: string, password: string, data: Record<string, unknown>) {
  const { url, anonKey } = stack();
  const res = await fetch(`${url}/auth/v1/signup`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: anonKey },
    body: JSON.stringify({ email: mail, password, data }),
  });
  return res.status;
}

const idOf = authIdByEmail;

const meta = (consents?: Record<string, string>) => ({ display_name: "Consent test", birthdate: "1994-02-02", consents });

afterAll(async () => {
  for (const id of created) {
    await admin().auth.admin.deleteUser(id);
    await admin().from("profiles").delete().eq("id", id);
    await admin().from("consents").delete().eq("user_id", id);
  }
});

describe("direct signup guards", () => {
  it("refuses a signup without consents and creates nothing", async () => {
    const mail = email();
    expect(await signup(mail, GOOD, meta())).toBeGreaterThanOrEqual(400);
    expect(await idOf(mail)).toBeUndefined();
  });

  it("refuses a signup missing one of the three consents", async () => {
    const mail = email();
    const two = { terms: CONSENTS.terms, privacy: CONSENTS.privacy };
    expect(await signup(mail, GOOD, meta(two))).toBeGreaterThanOrEqual(400);
    expect(await idOf(mail)).toBeUndefined();
  });

  it("refuses a 6-character password, also a Cyrillic one", async () => {
    for (const pw of ["abc123", "нууц12"]) {
      const mail = email();
      expect(await signup(mail, pw, meta(CONSENTS))).toBe(422);
      expect(await idOf(mail)).toBeUndefined();
    }
  });

  it("accepts a Cyrillic-only 8+ character password (review N1)", async () => {
    const mail = email();
    expect(await signup(mail, "нууцүгээ123", meta(CONSENTS))).toBe(200);
    const id = await idOf(mail);
    expect(id).toBeDefined();
    created.push(id!);
  });

  it("accepts a signup with all consents and a strong password", async () => {
    const mail = email();
    expect(await signup(mail, GOOD, meta(CONSENTS))).toBe(200);
    const id = await idOf(mail);
    expect(id).toBeDefined();
    created.push(id!);
    const rows = await admin().from("consents").select("kind").eq("user_id", id!);
    expect(rows.data?.map((r) => r.kind).sort()).toEqual(["cross_border", "privacy", "terms"]);
  });
});
