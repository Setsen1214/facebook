// Service-role client and demo-account helpers for the demo seed (spec 4.3 whitelist:
// supabase/seed/** only). Demo accounts use `@demo.invalid` emails, a random password that
// is never stored or printed, and an auth ban, so they cannot log in (AC-M6-18, R19).
import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CONSENT_VERSIONS } from "../../../src/config/consent-versions.ts";

type Env = Record<string, string | undefined>;
export type SeedDb = SupabaseClient;
type Res<T> = { data: T | null; error: { message: string } | null };

export const DEMO_DOMAIN = "@demo.invalid";
const SEED_CONSENTS = { terms: CONSENT_VERSIONS.terms, privacy: CONSENT_VERSIONS.privacy, cross_border: CONSENT_VERSIONS.cross_border };
const BAN = "876000h"; // about 100 years

export function seedDb(env: Env): SeedDb {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const demoEmail = (key: string) => `demo-${key}${DEMO_DOMAIN}`;

/** Random, never stored: nobody knows it, so it is unusable. */
export const unusablePassword = () => `${randomBytes(32).toString("base64url")}-Aa1!`;

/** Throws with the step name on error, returns data otherwise. */
export function must<T>(res: Res<T>, what: string): T {
  if (res.error || res.data === null) throw new Error(`${what}: ${res.error?.message ?? "no data"}`);
  return res.data;
}

/** Creates a banned demo auth user; the signup trigger makes the profile. Returns the id. */
export async function createDemoUser(db: SeedDb, key: string, displayName: string, birthdate: string): Promise<string> {
  const res = await db.auth.admin.createUser({
    email: demoEmail(key),
    password: unusablePassword(),
    email_confirm: true,
    ban_duration: BAN,
    user_metadata: { display_name: displayName, birthdate, consents: SEED_CONSENTS },
  });
  if (res.error || !res.data.user) throw new Error(`create demo user ${key}: ${res.error?.message}`);
  return res.data.user.id;
}

/** Inserts rows in chunks of 200 and returns the selected columns of every row. */
export async function insertMany<T = { id: string }>(
  db: SeedDb, table: string, rows: Record<string, unknown>[], select = "id",
): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < rows.length; i += 200) {
    const res = await db.from(table).insert(rows.slice(i, i + 200)).select(select);
    out.push(...must(res as Res<T[]>, `insert ${table}`));
  }
  return out;
}
