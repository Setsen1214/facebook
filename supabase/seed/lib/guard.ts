// Seed safety guard (AC-M6-18). Demo seed and clear refuse to run against production
// (NODE_ENV=production) unless the caller passes `--force` AND sets the confirmation var.
// Also checks that the service-role env needed by the seed is present.

type Env = Record<string, string | undefined>;
export type GuardResult = { ok: true } | { ok: false; reason: string };

export const CONFIRM_VAR = "SEED_DEMO_CONFIRM";
export const CONFIRM_VALUE = "yes-demo-data";
const REQUIRED = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const;

export function checkSeedAllowed(env: Env, argv: readonly string[]): GuardResult {
  const missing = REQUIRED.filter((k) => !env[k]?.trim());
  if (missing.length) return { ok: false, reason: `missing env: ${missing.join(", ")}` };
  if (env.NODE_ENV === "production") {
    if (!argv.includes("--force")) {
      return { ok: false, reason: `NODE_ENV=production: pass --force and set ${CONFIRM_VAR}=${CONFIRM_VALUE}` };
    }
    if (env[CONFIRM_VAR] !== CONFIRM_VALUE) {
      return { ok: false, reason: `NODE_ENV=production: ${CONFIRM_VAR} must be ${CONFIRM_VALUE}` };
    }
  }
  return { ok: true };
}
