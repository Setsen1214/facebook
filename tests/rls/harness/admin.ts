// RLS harness: local stack config, service-role client, anon client and raw SQL.
// Config comes from env (CI) or from `supabase status -o json` (local), never from src/config.
import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export type Db = SupabaseClient<Database>;

type StackConfig = { url: string; anonKey: string; serviceKey: string };

let config: StackConfig | undefined;

function readStatus(): Record<string, string> {
  const text = execFileSync("supabase", ["status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return JSON.parse(text.slice(text.indexOf("{"))) as Record<string, string>;
}

/** Local stack URL and keys. Env wins; otherwise asks the Supabase CLI. */
export function stack(): StackConfig {
  if (config) return config;
  const env = process.env;
  const status: Record<string, string | undefined> =
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY
      ? {}
      : readStatus();
  const url = env.NEXT_PUBLIC_SUPABASE_URL ?? status.API_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? status.ANON_KEY;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY ?? status.SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    throw new Error("RLS harness: local Supabase not found. Run `supabase start`.");
  }
  config = { url, anonKey, serviceKey };
  return config;
}

const NO_SESSION = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

/** Service role: bypasses RLS. Test setup and assertions only. */
export function admin(): Db {
  const { url, serviceKey } = stack();
  return createClient<Database>(url, serviceKey, { auth: NO_SESSION });
}

/** Anon key, no user. */
export function anon(): Db {
  const { url, anonKey } = stack();
  return createClient<Database>(url, anonKey, { auth: NO_SESSION });
}

/** Client that sends a user's access token on every request. */
export function withToken(accessToken: string): Db {
  const { url, anonKey } = stack();
  return createClient<Database>(url, anonKey, {
    auth: NO_SESSION,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/** Runs SQL as the postgres superuser through pg-meta (local stack only). */
export async function sql<T = Record<string, unknown>>(query: string): Promise<T[]> {
  const { url, serviceKey } = stack();
  const res = await fetch(`${url}/pg/query`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
    body: JSON.stringify({ query }),
  });
  const body = (await res.json()) as unknown;
  if (!res.ok) throw new Error(`sql failed (${res.status}): ${JSON.stringify(body)}`);
  return body as T[];
}

/** Auth user id for an email, read straight from auth.users (no 1000-user page limit). */
export async function authIdByEmail(email: string): Promise<string | undefined> {
  const rows = await sql<{ id: string }>(`select id from auth.users where lower(email) = lower('${email.replace(/'/g, "''")}')`);
  return rows[0]?.id;
}
