// E2E users made directly on the local stack (service role, test setup only).
import { randomBytes, randomUUID } from "node:crypto";
import { admin, authIdByEmail } from "../../rls/harness/admin";
import { CONSENT_VERSIONS } from "../../../src/config/consent-versions";

export const E2E_PASSWORD = "E2e-local-pass-1";

export const uniqueEmail = (tag: string) => `e2e.${tag}.${randomUUID().slice(0, 8)}@example.test`;

/** A random private IPv4 for x-forwarded-for, so IP rate limits do not leak between tests. */
export const fakeIp = () => `10.${[...randomBytes(3)].join(".")}`;

/** YYYY-MM-DD for someone who turns `years` old `daysAgo` days ago (Asia/Ulaanbaatar is UTC+8). */
export function birthdateForAge(years: number, daysAgo = 30): string {
  const d = new Date(Date.now() + 8 * 3600_000 - daysAgo * 86_400_000);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  return d.toISOString().slice(0, 10);
}

type Options = { birthdate?: string; role?: "user" | "moderator" | "admin"; confirmed?: boolean };

/** Creates a user through the admin API; the signup trigger builds profile, roles and consents. */
export async function createUser(tag: string, options: Options = {}) {
  const email = uniqueEmail(tag);
  const db = admin();
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: E2E_PASSWORD,
    email_confirm: options.confirmed ?? true,
    user_metadata: {
      display_name: "Туршилт Хэрэглэгч",
      birthdate: options.birthdate ?? birthdateForAge(30),
      consents: { terms: CONSENT_VERSIONS.terms, privacy: CONSENT_VERSIONS.privacy, cross_border: CONSENT_VERSIONS.cross_border },
    },
  });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  if (options.role && options.role !== "user") {
    const res = await db.from("user_roles").update({ role: options.role }).eq("user_id", data.user.id);
    if (res.error) throw new Error(`set role failed: ${res.error.message}`);
  }
  return { id: data.user.id, email };
}

/** True when an auth user with this email exists. */
export async function userExists(email: string): Promise<boolean> {
  return (await authIdByEmail(email)) !== undefined;
}
