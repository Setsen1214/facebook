import { z } from "zod";

// The only file allowed to read process.env (spec 4.5, AC-M0-05).
const bool = z
  .enum(["true", "false", "1", "0", ""])
  .optional()
  .transform((v) => v === "true" || v === "1");

const required = z.string().trim().min(1, "is required");

export const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: required,
  SUPABASE_SERVICE_ROLE_KEY: required,
  SITE_URL: z.string().url(),
  ID_HMAC_PEPPER: required,
  PHONE_HMAC_PEPPER: required,
  IP_HASH_SALT: required,
  CRON_SECRET: required,
  REAUTH_SECRET: required,
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  TEEN_SPACE_ENABLED: bool,
  TEEN_SIGNUP_CAP: z.coerce.number().int().positive().default(50),
  ID_IMAGE_MAX_AGE_DAYS: z.coerce.number().int().positive().default(7),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  SUPABASE_DB_URL: z.string().optional(),
  // Test-only: lets the E2E production server serve /ui-kit. Honoured on localhost only.
  TEST_UI_KIT: bool,
  // Vercel Analytics script (AC-M6-12): set on the Vercel project; off locally.
  ANALYTICS_ENABLED: bool,
});

export type Env = z.infer<typeof envSchema>;

type Source = Record<string, string | undefined>;

/** Parses a raw env object. Throws one clear error listing every bad variable. */
export function parseEnv(source: Source): Env {
  const cleaned = Object.fromEntries(
    Object.entries(source).map(([k, v]) => [k, v === "" ? undefined : v]),
  );
  const result = envSchema.safeParse(cleaned);
  if (result.success) return result.data;
  const lines = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
  throw new Error(
    `Invalid environment configuration. Fix these variables (see .env.example):\n${lines.join("\n")}`,
  );
}

let cached: Env | undefined;

/** Server env, validated once on first use. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

/** Public values. Literal reads so Next.js can inline them into the browser bundle. */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
};

/** True in `next build` / `next start`. Dev-only pages (for example /ui-kit) return 404 when set. */
export const isProduction = process.env.NODE_ENV === "production";

/** Dev-only pages show in dev, or in an E2E production server on localhost (TEST_UI_KIT=1). */
export function devPagesEnabled(): boolean {
  if (!isProduction) return true;
  const env = getEnv();
  return env.TEST_UI_KIT && new URL(env.SITE_URL).hostname === "localhost";
}

/** True in the Node.js server runtime (Next sets NEXT_RUNTIME; instrumentation uses it). */
export function isNodeRuntime(): boolean {
  return process.env.NEXT_RUNTIME === "nodejs";
}
