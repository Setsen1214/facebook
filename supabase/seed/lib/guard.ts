// Seed safety guard (AC-M6-18, review fix M5). Demo seed and clear run only against a
// local stack: the Supabase URL host must be `localhost` or `127.0.0.1`. The single
// override is `--force` AND `SEED_CONFIRM=<project-ref>`, where the ref is the first label
// of the URL host (`<ref>.supabase.co`), so a typo or a copied env never hits production.
// Also checks that the service-role env needed by the seed is present.

type Env = Record<string, string | undefined>;
export type GuardResult = { ok: true } | { ok: false; reason: string };

export const CONFIRM_VAR = "SEED_CONFIRM";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);
const REQUIRED = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const;

/** URL host, or null when the URL does not parse. */
function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** Project ref expected in SEED_CONFIRM: the first label of the host. */
export const projectRef = (host: string) => host.split(".")[0] ?? "";

export function checkSeedAllowed(env: Env, argv: readonly string[]): GuardResult {
  const missing = REQUIRED.filter((k) => !env[k]?.trim());
  if (missing.length) return { ok: false, reason: `missing env: ${missing.join(", ")}` };
  const host = hostOf(env.NEXT_PUBLIC_SUPABASE_URL!.trim());
  if (!host) return { ok: false, reason: "NEXT_PUBLIC_SUPABASE_URL is not a URL" };
  if (LOCAL_HOSTS.has(host)) return { ok: true };
  if (!argv.includes("--force")) {
    return { ok: false, reason: `non-local host ${host}: pass --force and set ${CONFIRM_VAR}=<project-ref>` };
  }
  if (!env[CONFIRM_VAR] || env[CONFIRM_VAR] !== projectRef(host)) {
    return { ok: false, reason: `non-local host ${host}: ${CONFIRM_VAR} must equal the project ref` };
  }
  return { ok: true };
}
