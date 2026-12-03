import { getEnv } from "@/config/env";

/**
 * Next.js calls register() once when a server instance starts, before it serves requests.
 * Validating env here makes missing or invalid variables stop the app at boot (AC-M0-05).
 */
export function register(): void {
  getEnv();
}
