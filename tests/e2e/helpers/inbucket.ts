// Local mail catcher (Mailpit, formerly Inbucket) on the Supabase stack, port 54324.
// Reads auth emails so E2E can follow confirm and reset links. Local stack only.
import { expect } from "@playwright/test";

const MAIL_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type Summary = { ID: string; Subject: string; Created: string };

async function search(email: string): Promise<Summary[]> {
  const res = await fetch(`${MAIL_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  if (!res.ok) throw new Error(`mailpit search failed: ${res.status}`);
  const body = (await res.json()) as { messages?: Summary[] };
  return body.messages ?? [];
}

/** Number of emails sent to this address so far. */
export async function mailCount(email: string): Promise<number> {
  return (await search(email)).length;
}

/**
 * Waits for the newest email to `email` (beyond `skip` older ones) and returns the first
 * auth link in it. `redirect_to` is pointed at `baseURL`, because the app's SITE_URL
 * in .env.local may name the normal dev port instead of the E2E one.
 */
export async function latestAuthLink(email: string, baseURL: string, skip = 0): Promise<string> {
  let id = "";
  await expect
    .poll(async () => {
      const list = await search(email);
      id = list.length > skip ? (list[0]?.ID ?? "") : "";
      return id;
    }, { timeout: 15_000 })
    .not.toBe("");
  const res = await fetch(`${MAIL_URL}/api/v1/message/${id}`);
  const body = (await res.json()) as { Text?: string; HTML?: string };
  const text = `${body.Text ?? ""} ${body.HTML ?? ""}`.replace(/&amp;/g, "&");
  const raw = text.match(/https?:\/\/[^\s"'<>]+\/auth\/v1\/verify[^\s"'<>)]*/)?.[0];
  if (!raw) throw new Error("no auth link in email");
  const url = new URL(raw);
  const redirect = url.searchParams.get("redirect_to");
  if (redirect) {
    const target = new URL(redirect);
    url.searchParams.set("redirect_to", `${baseURL}${target.pathname}${target.search}`);
  }
  return url.toString();
}
