// RLS harness users (AC-M0-08). One confirmed auth user per test persona.
// The signup trigger creates profile, profile_private, user_roles(user) and consents.
// Staff roles are then set through the service client (T-M1-05). user_main_verified gets
// a verified row (M1 Part D).
import { admin } from "./admin";
import { withTeenSignup } from "./teen-flag";

export const PERSONAS = [
  "user_main",
  "user_main_verified",
  "teen",
  "parent",
  "moderator",
  "admin",
] as const;

export type Persona = (typeof PERSONAS)[number];
export type Actor = Persona | "anon";

/** Shared local-only password. Never used outside the local stack. */
export const TEST_PASSWORD = "Rls-harness-local-1!";

/** Birthdates on a fixed calendar so ages do not drift into another bracket soon. */
const BIRTHDATE: Record<Persona, string> = {
  user_main: "1995-04-10",
  user_main_verified: "1992-08-21",
  teen: "2012-06-15",
  parent: "1980-01-30",
  moderator: "1990-03-03",
  admin: "1988-11-11",
};

/** Role in user_roles. Never taken from user metadata. */
export const ROLE: Record<Persona, "user" | "moderator" | "admin"> = {
  user_main: "user",
  user_main_verified: "user",
  teen: "user",
  parent: "user",
  moderator: "moderator",
  admin: "admin",
};

export const CONSENTS = { terms: "test-v1", privacy: "test-v1", cross_border: "test-v1" };

export function emailOf(persona: Persona): string {
  return `rls.${persona.replace(/_/g, "-")}@example.test`;
}

export type HarnessUser = { persona: Persona; id: string; email: string };

const cache = new Map<Persona, HarnessUser>();

// Pages through every auth user: long-lived local stacks collect more than 1000 test users.
async function findByEmail(email: string): Promise<string | undefined> {
  for (let page = 1; page < 100; page++) {
    const { data, error } = await admin().auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers failed: ${error.message}`);
    const hit = data.users.find((u) => u.email === email);
    if (hit || data.users.length < 1000) return hit?.id;
  }
  return undefined;
}

/** Creates the persona's confirmed auth user once (idempotent across runs). */
export async function ensureUser(persona: Persona): Promise<HarnessUser> {
  const hit = cache.get(persona);
  if (hit) return hit;
  const email = emailOf(persona);
  let id = await findByEmail(email);
  if (!id) {
    const create = () => admin().auth.admin.createUser({
      email,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: `RLS ${persona}`, birthdate: BIRTHDATE[persona], consents: CONSENTS },
    });
    // M5: teen signups need the teen_space flag and room under the cap (DB trigger).
    const { data, error } = persona === "teen" ? await withTeenSignup(create) : await create();
    if (error || !data.user) throw new Error(`createUser ${persona} failed: ${error?.message}`);
    id = data.user.id;
  }
  const role = await admin().from("user_roles").update({ role: ROLE[persona] }).eq("user_id", id);
  if (role.error) throw new Error(`set role ${persona} failed: ${role.error.message}`);
  if (persona === "user_main_verified") await markVerified(id);
  const user = { persona, id, email };
  cache.set(persona, user);
  return user;
}

/** Verified row written with the service role (test setup only). */
export async function markVerified(userId: string): Promise<void> {
  const { error } = await admin().from("verifications").upsert({
    user_id: userId, verified: true, verified_at: new Date().toISOString(), method: "manual_id", locked: false,
  });
  if (error) throw new Error(`mark verified failed: ${error.message}`);
}

export async function ensureAllUsers(): Promise<HarnessUser[]> {
  const out: HarnessUser[] = [];
  for (const p of PERSONAS) out.push(await ensureUser(p));
  return out;
}
