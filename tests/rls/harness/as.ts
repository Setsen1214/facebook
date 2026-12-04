// as(actor): a Supabase client acting as a persona with a real JWT, or as anon.
// Usage: `(await as("user_main")).from("feature_flags").select()`.
import { anon, stack, withToken, type Db } from "./admin";
import { ensureUser, TEST_PASSWORD, type Actor, type Persona } from "./users";
import { createClient } from "@supabase/supabase-js";
import { upgradeToAal2 } from "./mfa";

const tokens = new Map<Persona, string>();
const STAFF: ReadonlySet<Persona> = new Set(["moderator", "admin"]);

async function signIn(persona: Persona, aal2: boolean): Promise<string> {
  const user = await ensureUser(persona);
  const { url, anonKey } = stack();
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.signInWithPassword({ email: user.email, password: TEST_PASSWORD });
  if (error || !data.session) throw new Error(`sign-in ${persona} failed: ${error?.message}`);
  return aal2 ? upgradeToAal2(auth, user.id) : data.session.access_token;
}

/**
 * Signs the persona in through GoTrue on the local stack and returns its access token.
 * Staff personas (moderator, admin) are upgraded to aal2 with a fresh TOTP factor.
 */
export async function tokenFor(persona: Persona): Promise<string> {
  const hit = tokens.get(persona);
  if (hit) return hit;
  const token = await signIn(persona, STAFF.has(persona));
  tokens.set(persona, token);
  return token;
}

/** Password-only (aal1) token, also for staff: used to prove the DB denies staff at aal1. */
export async function aal1TokenFor(persona: Persona): Promise<string> {
  return signIn(persona, false);
}

/** Client acting as the persona at aal1 (no TOTP step). */
export async function asAal1(persona: Persona): Promise<Db> {
  return withToken(await aal1TokenFor(persona));
}

export async function as(actor: Actor): Promise<Db> {
  if (actor === "anon") return anon();
  return withToken(await tokenFor(actor));
}

/** Decodes the JWT payload (no verification; the stack already verified it). */
export function claims(token: string): Record<string, unknown> {
  const payload = token.split(".")[1] ?? "";
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
}
