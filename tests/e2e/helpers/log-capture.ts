// Captured logs for leak checks (AC-M1-34, AC-X-04 start): the Next dev server output that
// playwright.config tees to test-results/e2e-server.log, plus the local Supabase container
// logs (Postgres, PostgREST, Auth, Storage, Kong). Used to prove a plain value (a register
// number) never reaches any log.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

export const SERVER_LOG = "test-results/e2e-server.log";
const CONTAINERS = ["db", "rest", "auth", "storage", "kong"].map((c) => `supabase_${c}_bodit`);

function containerLog(name: string, since: string): string {
  try {
    return execFileSync("docker", ["logs", "--since", since, name], {
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024,
    });
  } catch (error) {
    const e = error as { stdout?: string; stderr?: string };
    return `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
}

/** All captured log text since `since` (RFC 3339 or a duration such as "30m"). */
export function capturedLogs(since = "60m"): string {
  const server = existsSync(SERVER_LOG) ? readFileSync(SERVER_LOG, "utf8") : "";
  return [server, ...CONTAINERS.map((c) => containerLog(c, since))].join("\n");
}

/** Every spelling of a register number a log could hold: as typed, normalized, lowercase. */
export function variants(value: string): string[] {
  const compact = value.replace(/[\s-]/g, "");
  return [...new Set([value, compact, compact.toUpperCase(), compact.toLowerCase(), compact.slice(2)])];
}

/** The variants of `value` found in the captured logs (empty when none leaked). */
export function leaksInLogs(value: string, since?: string): string[] {
  const text = capturedLogs(since);
  return variants(value).filter((v) => v.length >= 8 && text.includes(v));
}
