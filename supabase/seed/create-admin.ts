// First admin account (AC-M1-17). Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:admin
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (from .env.local locally).
// Idempotent: an existing user keeps its password and only gets a confirmed email and the
// admin role. Never prints the password. Service role: whitelisted seed script (spec 4.3).
import { createClient } from "@supabase/supabase-js";
import { CONSENT_VERSIONS } from "../../src/config/consent-versions.ts";

type Env = Record<string, string | undefined>;
type Log = (line: string) => void;
// Narrow view of the Supabase client so tests can pass a fake.
export type SeedClient = {
  auth: { admin: {
    listUsers: (o: { page: number; perPage: number }) => Promise<{ data: { users: { id: string; email?: string }[] }; error: unknown }>;
    createUser: (o: Record<string, unknown>) => Promise<{ data: { user: { id: string } | null }; error: unknown }>;
    updateUserById: (id: string, o: Record<string, unknown>) => Promise<{ error: unknown }>;
  } };
  from: (t: "user_roles") => { update: (v: Record<string, unknown>) => { eq: (c: string, v: string) => PromiseLike<{ error: unknown }> } };
  rpc: (fn: "write_audit", args: Record<string, unknown>) => PromiseLike<{ error: unknown }>;
};

const REQUIRED = ["ADMIN_EMAIL", "ADMIN_PASSWORD", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const;
// Consent rows for a seeded staff account are marked as seeded, not as form consent.
const SEED_CONSENTS = { terms: CONSENT_VERSIONS.terms, privacy: CONSENT_VERSIONS.privacy, cross_border: CONSENT_VERSIONS.cross_border };

async function findUserId(db: SeedClient, email: string): Promise<string | undefined> {
  for (let page = 1; page < 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("listUsers failed");
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit || data.users.length < 1000) return hit?.id;
  }
  return undefined;
}

/** Returns the process exit code. */
export async function createAdmin(env: Env, client?: SeedClient, log: Log = console.log): Promise<number> {
  const missing = REQUIRED.filter((k) => !env[k]?.trim());
  if (missing.length) {
    log(`create-admin: missing env: ${missing.join(", ")}`);
    return 1;
  }
  const email = env.ADMIN_EMAIL!.trim().toLowerCase();
  const db = client ?? (createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) as unknown as SeedClient);

  let id = await findUserId(db, email);
  const created = !id;
  if (!id) {
    const res = await db.auth.admin.createUser({
      email,
      password: env.ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: "Админ", birthdate: "1990-01-01", consents: SEED_CONSENTS },
    });
    if (res.error || !res.data.user) throw new Error("createUser failed");
    id = res.data.user.id;
  } else {
    const res = await db.auth.admin.updateUserById(id, { email_confirm: true });
    if (res.error) throw new Error("confirm email failed");
  }
  const role = await db.from("user_roles").update({ role: "admin", granted_at: new Date().toISOString() }).eq("user_id", id);
  if (role.error) throw new Error("set role failed");
  const audit = await db.rpc("write_audit", { p_action: "role_change", p_target_type: "user", p_target_id: id, p_details: { role: "admin", via: "seed" } });
  if (audit.error) throw new Error("audit failed");

  log(`create-admin: ${created ? "created" : "updated"} admin ${id} (email confirmed, role admin).`);
  log("create-admin: sign in at /admin/login, set up TOTP, then change this password in /settings.");
  return 0;
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  createAdmin(process.env).then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.error(`create-admin: failed (${error instanceof Error ? error.message : "unknown"})`);
      process.exit(1);
    },
  );
}
