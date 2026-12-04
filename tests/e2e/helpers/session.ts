// Reads the Supabase session from browser cookies and tries a refresh against the local
// auth server, to prove that "logout everywhere" revoked another device (AC-M1-10).
import type { Cookie } from "@playwright/test";
import { stack } from "../../rls/harness/admin";

/** Joins chunked `sb-*-auth-token(.N)` cookies and decodes the stored session. */
export function sessionFromCookies(cookies: Cookie[]): { refresh_token: string } {
  const parts = cookies
    .filter((c) => /^sb-.*-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const raw = parts.map((c) => c.value).join("");
  const json = raw.startsWith("base64-") ? Buffer.from(raw.slice(7), "base64url").toString("utf8") : decodeURIComponent(raw);
  return JSON.parse(json) as { refresh_token: string };
}

export async function refreshWorks(cookies: Cookie[]): Promise<boolean> {
  const { url, anonKey } = stack();
  const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: anonKey, "content-type": "application/json" },
    body: JSON.stringify({ refresh_token: sessionFromCookies(cookies).refresh_token }),
  });
  return res.ok;
}
