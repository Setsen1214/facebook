// as(actor): a Supabase client acting as a persona with a real JWT, or as anon.
// Usage: `(await as("user_main")).from("feature_flags").select()`.
import { anon, stack, withToken, type Db } from "./admin";
import { ensureUser, TEST_PASSWORD, type Actor, type Persona } from "./users";
import { createClient } from "@supabase/supabase-js";

const tokens = new Map<Persona, string>();

/** Signs the persona in through GoTrue on the local stack and returns its access token. */
export async function tokenFor(persona: Persona): Promise<string> {
  const hit = tokens.get(persona);
  if (hit) return hit;
  const user = await ensureUser(persona);
  const { url, anonKey } = stack();
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.signInWithPassword({ email: user.email, password: TEST_PASSWORD });
  if (error || !data.session) throw new Error(`sign-in ${persona} failed: ${error?.message}`);
  tokens.set(persona, data.session.access_token);
  return data.session.access_token;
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
